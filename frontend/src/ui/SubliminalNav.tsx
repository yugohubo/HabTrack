import React from 'react';
import { haptics } from '../core/platform/haptics';
import { UILayer } from '../core/types';
import { useI18n } from '../i18n';

interface SubliminalNavProps {
  activeLayer: UILayer;
  onChangeLayer: (layer: UILayer) => void;
}

export const SubliminalNav: React.FC<SubliminalNavProps> = ({
  activeLayer,
  onChangeLayer,
}) => {
  const { t } = useI18n();

  return (
    <nav className="subliminal-dock" aria-label={t.nav.ariaLabel}>
      <div className="subliminal-dock-inner">
        <button
          type="button"
          className={`subliminal-link ${activeLayer === 'flow' ? 'active' : ''}`}
          onClick={() => {
            if (activeLayer !== 'flow') haptics.tapLight();
            onChangeLayer('flow');
          }}
        >
          <span className="subliminal-word">{t.nav.flow}</span>
          <svg
            viewBox="0 0 28 5"
            className="subliminal-flow-wave"
            aria-hidden="true"
          >
            <path
              d="M1 2.5 Q 7.5 0.5, 14 2.5 T 27 2.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
          </svg>
        </button>

        <span className="subliminal-divider" aria-hidden="true" />

        <button
          type="button"
          className={`subliminal-link ${activeLayer === 'frame' ? 'active' : ''}`}
          onClick={() => {
            if (activeLayer !== 'frame') haptics.tapLight();
            onChangeLayer('frame');
          }}
        >
          <span className="subliminal-frame-box">
            <span className="subliminal-word">{t.nav.frame}</span>
          </span>
        </button>
      </div>
    </nav>
  );
};
