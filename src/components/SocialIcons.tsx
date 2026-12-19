interface IconProps {
  size?: number;
}

/**
 * Facebook brand mark.
 * @param {IconProps} props Icon props.
 * @param size Icon size in pixels.
 * @returns The icon element.
 */
export function FacebookIcon({ size = 20 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="fill-current shrink-0">
      <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z" />
    </svg>
  );
}

/**
 * Instagram brand mark.
 * @param {IconProps} props Icon props.
 * @param size Icon size in pixels.
 * @returns The icon element.
 */
export function InstagramIcon({ size = 20 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="fill-current shrink-0">
      <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-3.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z" />
    </svg>
  );
}

/**
 * YouTube brand mark.
 * @param {IconProps} props Icon props.
 * @param size Icon size in pixels.
 * @returns The icon element.
 */
export function YoutubeIcon({ size = 20 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="fill-current shrink-0">
      <path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.9C18.2 5 12 5 12 5s-6.2 0-7.8.3a2.6 2.6 0 0 0-1.8 1.9A27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.9C5.8 19 12 19 12 19s6.2 0 7.8-.3a2.6 2.6 0 0 0 1.8-1.9A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
    </svg>
  );
}

/**
 * TikTok brand mark.
 * @param {IconProps} props Icon props.
 * @param size Icon size in pixels.
 * @returns The icon element.
 */
export function TikTokIcon({ size = 20 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="fill-current shrink-0">
      <path d="M16.6 3h-2.4v11.2a2.9 2.9 0 1 1-2.9-2.9c.4 0 .8.1 1.2.2V8.7a5.7 5.7 0 1 0 4.1 5.5V8.9c1.2.8 2.4 1.2 3.8 1.1V7.4c-2.1-.3-3.4-1.8-3.8-3.9z" />
    </svg>
  );
}
