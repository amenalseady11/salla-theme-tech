import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { getCdnImageSrcSet, getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { blockLinkUrl } from '../../lib/blockLink';

/**
 * Device spotlight (عرض الجهاز): the Voltaro theme's own home block, declared in
 * twilight.json as `home.tech-hero` and registered in app/router.tsx.
 * Styling: app/styles/06-theme/_tech.scss.
 */

/** One item of the block's `highlights` collection (twilight.json `highlights.*`). */
export interface HeroHighlight {
  title?: string;
  text?: string;
  url?: string;
  url__type?: string;
}

export interface TechHeroData {
  image?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  button_text?: string;
  /** twilight.json `url`: where the button goes. */
  url?: string;
  url__type?: string;
  badge?: string;
  highlights?: HeroHighlight[];
  position?: number;
  [key: string]: unknown;
}

export interface TechHeroProps {
  data: TechHeroData;
}

/** CDN widths for the block's photo, so the browser never downloads the original upload. */
const WIDTHS = [480, 640, 828, 1080, 1280] as const;

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export const TechHero = memo(function TechHero({ data }: TechHeroProps) {
  const title = text(data.title);
  const image = text(data.image);
  if (!title && !image) return null;

  const href = blockLinkUrl(data);
  const buttonText = text(data.button_text);
  const specs = (data.highlights ?? []).filter((spec) => text(spec.title)).slice(0, 4);
  const eager = !data.position;

  return (
    <div className="container">
      <div className="tech-hero">
        <div className="tech-hero__text">
          <div className="tech-hero__top">
            {text(data.eyebrow) && <p className="tech-hero__eyebrow">{text(data.eyebrow)}</p>}
            {text(data.badge) && <span className="tech-hero__badge">{text(data.badge)}</span>}
          </div>
          {title && <h2 className="tech-hero__title">{title}</h2>}
          {text(data.description) && <p className="tech-hero__desc">{text(data.description)}</p>}
          {specs.length > 0 && (
            <ul className="tech-hero__specs">
              {specs.map((spec, index) => (
                <li key={index} className="tech-hero__spec">
                  <strong>{text(spec.title)}</strong>
                  {text(spec.text) && <span>{text(spec.text)}</span>}
                </li>
              ))}
            </ul>
          )}
          {href && buttonText && (
            <Link to={href} className="theme-btn">
              {buttonText}
              <i className="sicon-arrow-left" aria-hidden="true"></i>
            </Link>
          )}
        </div>
        {image && (
          <div className="tech-hero__media">
            <img
              src={getCdnImageUrl(image, { width: 828 }) ?? image}
              srcSet={getCdnImageSrcSet(image, WIDTHS)}
              sizes="(min-width: 1024px) 45vw, 90vw"
              width="800"
              height="600"
              alt={title}
              loading={eager ? 'eager' : 'lazy'}
              decoding={eager ? 'sync' : 'async'}
            />
          </div>
        )}
      </div>
    </div>
  );
});
