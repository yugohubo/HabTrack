import React from 'react';

interface PanelProps {
  ariaLabel?: string;
  className?: string;
  title?: string;
  centerTitle?: boolean;
  rightSlot?: React.ReactNode;
  borderlessHeader?: boolean;
  children?: React.ReactNode;
}

export const Panel: React.FC<PanelProps> = ({
  ariaLabel,
  className = '',
  title,
  centerTitle = false,
  rightSlot,
  borderlessHeader = false,
  children,
}) => {
  return (
    <section className={`noir-panel ${className}`.trim()} aria-label={ariaLabel}>
      {(title || rightSlot) && (
        <div
          className={`panel-bar ${borderlessHeader ? 'borderless' : ''} ${
            centerTitle ? 'is-centered' : ''
          }`.trim()}
        >
          {centerTitle && <span className="panel-bar-spacer" aria-hidden="true" />}
          {title ? (
            <span className={`micro-label ${centerTitle ? 'panel-title-centered' : ''}`.trim()}>
              {title}
            </span>
          ) : (
            <span />
          )}
          {centerTitle ? (
            <div className="panel-bar-right">{rightSlot}</div>
          ) : (
            rightSlot
          )}
        </div>
      )}
      {children}
    </section>
  );
};
