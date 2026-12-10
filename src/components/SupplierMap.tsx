import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { SearchLocation, SupplierWithDistance } from '../types';

interface SupplierMapProps {
  center: SearchLocation;
  suppliers: SupplierWithDistance[];
  activeSupplierId: string;
  maxDistanceKm: number | null;
  onSelectSupplier: (id: string) => void;
  onPickCenter: (lat: number, lng: number) => void;
}

export function SupplierMap({
  center,
  suppliers,
  activeSupplierId,
  maxDistanceKm,
  onSelectSupplier,
  onPickCenter,
}: SupplierMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectSupplier);
  const onPickRef = useRef(onPickCenter);

  onSelectRef.current = onSelectSupplier;
  onPickRef.current = onPickCenter;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    map.on('click', (event: L.LeafletMouseEvent) => {
      onPickRef.current(
        Math.round(event.latlng.lat * 10000) / 10000,
        Math.round(event.latlng.lng * 10000) / 10000,
      );
    });

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
  }, [center.lat, center.lng]);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (maxDistanceKm && maxDistanceKm > 0) {
      L.circle([center.lat, center.lng], {
        radius: maxDistanceKm * 1000,
        color: '#2563eb',
        weight: 1.5,
        opacity: 0.45,
        fillColor: '#60a5fa',
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(layer);
    }

    const userIcon = L.divIcon({
      className: 'jalsetu-user-marker',
      html: '<div class="jalsetu-user-dot" title="Search center"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
    L.marker([center.lat, center.lng], { icon: userIcon, interactive: false }).addTo(layer);

    suppliers.forEach((supplier) => {
      const isActive = supplier.id === activeSupplierId;
      const isClosed = !supplier.isOpen || supplier.stockCount <= 0;
      const stateClass = isActive ? 'is-active' : isClosed ? 'is-closed' : '';
      const pinIcon = L.divIcon({
        className: 'jalsetu-leaflet-pin',
        html: `<div class="jalsetu-pin-bubble ${stateClass}">₹${supplier.price}</div>`,
        iconSize: [60, 38],
        iconAnchor: [30, 38],
      });

      const marker = L.marker([supplier.lat, supplier.lng], {
        icon: pinIcon,
        zIndexOffset: isActive ? 500 : 100,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRef.current(supplier.id);
      });

      marker.bindTooltip(
        `${supplier.businessName} · ₹${supplier.price}/jar · ${supplier.distanceKm} km`,
        { direction: 'top', offset: [0, -34] },
      );

      marker.addTo(layer);
    });
  }, [center.lat, center.lng, suppliers, activeSupplierId, maxDistanceKm]);

  return (
    <div className="relative w-full h-[360px] md:h-[430px] rounded-xl overflow-hidden border border-[#cfe0f2] bg-[#e4effa]">
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label="Interactive map of verified water jar suppliers"
      />
    </div>
  );
}
