import React, { useEffect } from 'react';
import { getStationBySlug, getStationSlug } from '../utils/slugify.js';
import { METRO_LINES } from '../data/lines.js';
import { INTERCHANGES } from '../data/interchanges.js';
import { OFFICIAL_PARKING_RATES } from '../data/parkingInfo.js';
import { OFFICIAL_TRAIN_TIMINGS } from '../data/trainTimings.js';
import { getStationGates } from '../data/stationGates.js';
import { getStationDirectionalTimings } from '../data/stationTimings.js';
import { TRANSLATIONS } from '../utils/i18n.js';
import { Train, Clock, Car, Info, ArrowLeft, ArrowRightLeft, ShieldCheck, Phone, CheckCircle2, Compass } from 'lucide-react';

import { NotFoundPage } from './NotFoundPage.jsx';
import { AdSenseUnit } from '../components/AdSenseUnit.jsx';
import { StationDetailModal } from '../components/StationDetailModal.jsx';

export function StationSeoPage({ stationSlug, onBackToHome, onPlanFromStation, lang = 'en' }) {
  const station = getStationBySlug(stationSlug);
  const gates = station ? getStationGates(station.id, station.name) : [];
  const directionalTimings = station ? getStationDirectionalTimings(station) : [];

  useEffect(() => {
    if (!station) return;

    const stationLines = (station.lines || []).map(lineId => METRO_LINES[lineId]).filter(Boolean);
    const lineNames = stationLines.map(l => l.name).join(', ');

    const timingInfo = directionalTimings && directionalTimings.length > 0 ? directionalTimings[0] : null;
    const firstTrainStr = timingInfo ? timingInfo.directionA.firstTrainWeekdays : '05:30 AM';
    const lastTrainStr = timingInfo ? timingInfo.directionA.lastTrainWeekdays : '11:30 PM';

    const pageTitle = `${station.name} Metro Station Timings, Lines, Fare & Parking | Kochi Metro`;
    const pageDesc = `${station.name} Metro Station (${lineNames}): First train at ${firstTrainStr} (weekdays) / 08:00 AM (Sundays), last train at ${lastTrainStr}. Check platform timetables, fare, parking rates & gate guide.`;
    const keywords = `${station.name} metro station, ${station.name} metro first train timing, ${station.name} metro last train timing, ${station.name} metro parking charges, ${station.name} metro lines, kochi metro ${station.name}`;
    const canonicalSlug = getStationSlug(station);
    const canonicalUrl = `https://kochi.metro.org.in/station/${canonicalSlug}/`;

    if (typeof window !== "undefined" && window.history && window.history.replaceState) {
      if (stationSlug !== canonicalSlug) {
        window.history.replaceState(null, "", `/station/${canonicalSlug}/`);
      }
    }

    document.title = pageTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = pageDesc;

    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.name = 'keywords';
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.content = keywords;

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // Scroll window to top on station page mount or slug change
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [station, stationSlug]);

  if (!station) {
    return <NotFoundPage lang={lang} onNavigate={onBackToHome} />;
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: 0, width: '100%', boxSizing: 'border-box' }}>
      {/* Top Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', gap: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onBackToHome}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'none',
            border: 'none',
            color: 'var(--accent-primary)',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
            padding: 0
          }}
        >
          <ArrowLeft size={16} />
          Back to Route Planner
        </button>

        {onPlanFromStation && (
          <button
            type="button"
            onClick={() => onPlanFromStation(station)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--accent-primary)',
              border: 'none',
              color: '#FFFFFF',
              fontWeight: 600,
              fontSize: '0.85rem',
              padding: '7px 14px',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <Compass size={14} />
            Plan Journey from {station.name}
          </button>
        )}
      </div>

      <StationDetailModal station={station} onClose={onBackToHome} lang={lang} isFullPage={true} />
    </div>
  );
}
