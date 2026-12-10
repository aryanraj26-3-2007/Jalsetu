import { clearWorkspaceAccessToken } from '../firebase';
import type { GoogleContactItem } from '../types';

const PEOPLE_BASE = 'https://people.googleapis.com/v1';

export class ContactsAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContactsAuthError';
  }
}

interface RawPerson {
  resourceName?: string;
  etag?: string;
  names?: Array<{ displayName?: string; givenName?: string; familyName?: string }>;
  phoneNumbers?: Array<{ value?: string; canonicalForm?: string }>;
  emailAddresses?: Array<{ value?: string }>;
  addresses?: Array<{ formattedValue?: string; streetAddress?: string; city?: string }>;
  organizations?: Array<{ name?: string; title?: string }>;
  birthdays?: Array<{ date?: { year?: number; month?: number; day?: number } }>;
  genders?: Array<{ formattedValue?: string; value?: string }>;
  biographies?: Array<{ value?: string }>;
}

function parsePerson(
  raw: RawPerson,
  sourceType: GoogleContactItem['sourceType'],
): GoogleContactItem {
  const nameObj = raw.names?.[0];
  const email = raw.emailAddresses?.[0]?.value || '';
  const phone = raw.phoneNumbers?.[0]?.canonicalForm || raw.phoneNumbers?.[0]?.value || '';
  const addrObj = raw.addresses?.[0];
  const address =
    addrObj?.formattedValue ||
    [addrObj?.streetAddress, addrObj?.city].filter(Boolean).join(', ') ||
    '';
  const orgObj = raw.organizations?.[0];
  const organization = [orgObj?.name, orgObj?.title].filter(Boolean).join(' · ');
  const bday = raw.birthdays?.[0]?.date;
  const birthday = bday
    ? [bday.year, bday.month?.toString().padStart(2, '0'), bday.day?.toString().padStart(2, '0')]
        .filter(Boolean)
        .join('-')
    : '';
  const gender = raw.genders?.[0]?.formattedValue || raw.genders?.[0]?.value || '';
  const notes = raw.biographies?.[0]?.value || '';

  return {
    resourceName: raw.resourceName || '',
    etag: raw.etag || '',
    displayName:
      nameObj?.displayName ||
      [nameObj?.givenName, nameObj?.familyName].filter(Boolean).join(' ') ||
      email ||
      phone ||
      'Unnamed contact',
    givenName: nameObj?.givenName || '',
    familyName: nameObj?.familyName || '',
    phone,
    email,
    address,
    organization,
    birthday,
    gender,
    notes,
    sourceType,
  };
}

async function peopleFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${PEOPLE_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    clearWorkspaceAccessToken();
    throw new ContactsAuthError('Your Google Contacts session expired. Reconnect Google Contacts to continue.');
  }

  if (!res.ok) {
    const errText = await res.text();
    let msg = `Google People API error (${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      if (parsed.error?.message) msg = parsed.error.message;
    } catch {
      // Keep generic message if non-JSON response
    }
    if (res.status === 403) {
      throw new ContactsAuthError(msg);
    }
    throw new Error(msg);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json() as Promise<T>;
}

export async function fetchMyGoogleProfile(accessToken: string): Promise<GoogleContactItem> {
  const data = await peopleFetch<RawPerson>(
    '/people/me?personFields=names,emailAddresses,phoneNumbers,addresses,organizations,birthdays,genders',
    accessToken,
  );
  return parsePerson(data, 'profile');
}

export async function listMyContacts(
  accessToken: string,
  pageSize = 60,
): Promise<GoogleContactItem[]> {
  const data = await peopleFetch<{ connections?: RawPerson[] }>(
    `/people/me/connections?personFields=names,emailAddresses,phoneNumbers,addresses,organizations,biographies,metadata&pageSize=${pageSize}&sortOrder=FIRST_NAME_ASCENDING`,
    accessToken,
  );
  return (data.connections || []).map((c) => parsePerson(c, 'contact'));
}

export async function listOtherContacts(
  accessToken: string,
  pageSize = 40,
): Promise<GoogleContactItem[]> {
  const data = await peopleFetch<{ otherContacts?: RawPerson[] }>(
    `/otherContacts?readMask=names,emailAddresses,phoneNumbers&pageSize=${pageSize}`,
    accessToken,
  );
  return (data.otherContacts || []).map((c) => parsePerson(c, 'other'));
}

export async function listDirectoryContacts(accessToken: string): Promise<GoogleContactItem[]> {
  try {
    const data = await peopleFetch<{ people?: RawPerson[] }>(
      '/people:listDirectoryPeople?readMask=names,emailAddresses,phoneNumbers,organizations&sources=DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE&pageSize=30',
      accessToken,
    );
    return (data.people || []).map((c) => parsePerson(c, 'directory'));
  } catch {
    // Consumer Gmail accounts do not have a Workspace domain directory; degrade gracefully.
    return [];
  }
}

export async function searchGoogleContacts(
  accessToken: string,
  query: string,
): Promise<GoogleContactItem[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return listMyContacts(accessToken);
  }
  const data = await peopleFetch<{ results?: Array<{ person?: RawPerson }> }>(
    `/people:searchContacts?query=${encodeURIComponent(trimmed)}&readMask=names,emailAddresses,phoneNumbers,addresses,organizations,biographies,metadata&pageSize=30`,
    accessToken,
  );
  return (data.results || [])
    .map((r) => r.person)
    .filter((p): p is RawPerson => Boolean(p))
    .map((p) => parsePerson(p, 'contact'));
}

export interface ContactWriteInput {
  givenName: string;
  familyName?: string;
  phone: string;
  email?: string;
  address?: string;
  organization?: string;
  notes?: string;
}

export async function createGoogleContact(
  accessToken: string,
  input: ContactWriteInput,
): Promise<GoogleContactItem> {
  const body: Record<string, unknown> = {
    names: [{ givenName: input.givenName.trim(), familyName: (input.familyName || '').trim() }],
    phoneNumbers: input.phone.trim() ? [{ value: input.phone.trim(), type: 'mobile' }] : [],
    emailAddresses: input.email?.trim() ? [{ value: input.email.trim(), type: 'other' }] : [],
    addresses: input.address?.trim()
      ? [{ formattedValue: input.address.trim(), type: 'home' }]
      : [],
    organizations: input.organization?.trim()
      ? [{ name: input.organization.trim() }]
      : [],
    biographies: input.notes?.trim()
      ? [{ value: input.notes.trim(), contentType: 'TEXT_PLAIN' }]
      : [],
  };

  const created = await peopleFetch<RawPerson>(
    '/people:createContact?personFields=names,emailAddresses,phoneNumbers,addresses,organizations,biographies',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
  return parsePerson(created, 'contact');
}

export async function updateGoogleContact(
  accessToken: string,
  resourceName: string,
  etag: string,
  input: ContactWriteInput,
): Promise<GoogleContactItem> {
  const body: Record<string, unknown> = {
    etag,
    names: [{ givenName: input.givenName.trim(), familyName: (input.familyName || '').trim() }],
    phoneNumbers: input.phone.trim() ? [{ value: input.phone.trim(), type: 'mobile' }] : [],
    emailAddresses: input.email?.trim() ? [{ value: input.email.trim(), type: 'other' }] : [],
    addresses: input.address?.trim()
      ? [{ formattedValue: input.address.trim(), type: 'home' }]
      : [],
    organizations: input.organization?.trim()
      ? [{ name: input.organization.trim() }]
      : [],
    biographies: input.notes?.trim()
      ? [{ value: input.notes.trim(), contentType: 'TEXT_PLAIN' }]
      : [],
  };

  const updateFields = [
    'names',
    'phoneNumbers',
    'emailAddresses',
    'addresses',
    'organizations',
    'biographies',
  ].join(',');

  const updated = await peopleFetch<RawPerson>(
    `/${resourceName}:updateContact?updatePersonFields=${updateFields}&personFields=${updateFields}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    },
  );
  return parsePerson(updated, 'contact');
}

export async function deleteGoogleContact(
  accessToken: string,
  resourceName: string,
): Promise<void> {
  await peopleFetch<Record<string, never>>(
    `/${resourceName}:deleteContact`,
    accessToken,
    { method: 'DELETE' },
  );
}
