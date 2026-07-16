export type AppIconName =
  | 'alert'
  | 'barbell'
  | 'balance'
  | 'biceps'
  | 'bodyPosition'
  | 'boulder'
  | 'brain'
  | 'breathing'
  | 'campus'
  | 'climb'
  | 'coordination'
  | 'core'
  | 'delete'
  | 'dumbbell'
  | 'elastic'
  | 'endurance'
  | 'fear'
  | 'favorite'
  | 'finger'
  | 'floor'
  | 'focus'
  | 'footwork'
  | 'hangboard'
  | 'help'
  | 'kettlebell'
  | 'levelAdvanced'
  | 'levelBeginner'
  | 'levelIntermediate'
  | 'mental'
  | 'mobility'
  | 'moon'
  | 'movement'
  | 'noEquipment'
  | 'opposition'
  | 'pause'
  | 'physical'
  | 'play'
  | 'power'
  | 'profile'
  | 'pull'
  | 'push'
  | 'reading'
  | 'recycle'
  | 'route'
  | 'shoulder'
  | 'skip'
  | 'spark'
  | 'spraywall'
  | 'stop'
  | 'sun'
  | 'swissBall'
  | 'technical'
  | 'timer'
  | 'trx'
  | 'vest'
  | 'visualize'
  | 'wallOff'
  | 'warmup';

interface AppIconProps {
  name: AppIconName;
  className?: string;
  title?: string;
}

function levelBars(activeBars: 1 | 2 | 3) {
  return (
    <g>
      <rect x="4" y="14" width="4" height="6" rx="1.2" fill="currentColor" opacity={activeBars >= 1 ? 1 : 0.24} stroke="none" />
      <rect x="10" y="10" width="4" height="10" rx="1.2" fill="currentColor" opacity={activeBars >= 2 ? 1 : 0.24} stroke="none" />
      <rect x="16" y="6" width="4" height="14" rx="1.2" fill="currentColor" opacity={activeBars >= 3 ? 1 : 0.24} stroke="none" />
    </g>
  );
}

function iconPath(name: AppIconName) {
  switch (name) {
    case 'alert':
      return <path d="M12 4 3.5 19h17L12 4Zm0 5.4v4.8m0 3.1h.01" />;
    case 'barbell':
      return <path d="M3 9v6m3-8v10m3-5h6m3-5v10m3-8v6" />;
    case 'balance':
      return <path d="M12 3v17m-7-4h14M6.5 8.5h11M7.2 8.5 4 14h6.4L7.2 8.5Zm9.6 0-3.2 5.5H20l-3.2-5.5ZM9 20h6" />;
    case 'biceps':
      return <path d="M7 19.5c-1.6-1.2-2.4-3.1-2.1-5.1l.4-2.2c.2-1.2 1.8-1.5 2.4-.5l.8 1.4V7.8c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v3.5l1.2-1.1c.9-.8 2.1-1.2 3.3-1 2.2.3 3.9 2.2 3.9 4.5v1.1c0 3.4-2.7 6.2-6.2 6.2h-3.1c-1.5 0-3-.5-4.2-1.5ZM8.5 15h4.2m-.5-3.7 2.1 1.9" />;
    case 'bodyPosition':
      return <path d="M7 20V5h10v15M10 8h.01M15 10h.01M12 5.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Zm0 0v5.5m0 0-3 3.2m3-3.2 3.3 2.7M9 14.2l-2 3.3m8.3-3.8 2.2 3.5" />;
    case 'boulder':
      return <path d="m3.5 18.5 1.2-8.3L9 5l6.5.8 4.7 4.4-1.4 8.3H3.5Zm2.8-4.7 1.7-1.1 1.5 1.2-1 1.6-2.2-1.7Zm5.1-5.2 1.9-.8 1.4 1.5-1.5 1.3-1.8-2Zm4.2 4 2.2-.2.8 1.8-1.7 1.1-1.3-2.7Zm-5.1 4.2 1.6-1.1 1.8.9-.7 1.9h-2.4l-.3-1.7Z" />;
    case 'brain':
    case 'mental':
      return <path d="M11.8 20V5.1a3.1 3.1 0 0 0-5.6 1.8c0 .5.1 1 .3 1.4a3.5 3.5 0 0 0-1 5.8 3.6 3.6 0 0 0 2 6.4c.8 0 1.6-.3 2.2-.8.6.2 1.3.3 2.1.3Zm.4 0V5.1a3.1 3.1 0 0 1 5.6 1.8c0 .5-.1 1-.3 1.4a3.5 3.5 0 0 1 1 5.8 3.6 3.6 0 0 1-2 6.4c-.8 0-1.6-.3-2.2-.8-.6.2-1.3.3-2.1.3ZM8 10.2c1.5 0 2.6.7 3.8 1.9m-3.7 3.1c1.3-.1 2.5.4 3.7 1.5m4.2-6.5c-1.5 0-2.6.7-3.8 1.9m3.7 3.1c-1.3-.1-2.5.4-3.7 1.5" />;
    case 'breathing':
      return <path d="M5 11c2-2.8 4-2.8 7 0s5 2.8 7 0M5 16c2-2.8 4-2.8 7 0s5 2.8 7 0M7 6.7c1.5-1.4 3.3-1.4 5 0 1.7 1.4 3.5 1.4 5 0" />;
    case 'campus':
      return <path d="M7 3.5h10v17H7v-17Zm1.8 2.7h6.4m-6.4 3h6.4m-6.4 3h6.4m-6.4 3h6.4m-6.4 3h6.4" />;
    case 'climb':
      return <path d="M5 21V4h14v17M9 8h.01M15 7h.01M12 12h.01M8 16h.01M16 17h.01" />;
    case 'coordination':
      return <path d="M7 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-1-7.5 10-3M8 17l3-4.5M7 6.5l2.8 3.6" />;
    case 'core':
      return <path d="M5 17h14M7 16l3-6.5M10 9.5l4.8 1.5L19 16m-8.8-6.5L8.5 6.8m1.7 2.7-3.8 1.2M14.8 11l2.2-2.8M8.2 17v2m7.8-2v2M9.7 5.8a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z" />;
    case 'delete':
      return <path d="M5 7h14M9 7V5h6v2m-8 0 1 13h8l1-13M10 10v7m4-7v7" />;
    case 'dumbbell':
      return <path d="m4 9 3-3 11 11-3 3L4 9Zm2-4 3 3m6 6 3 3M3 10l3-3m12 12 3-3" />;
    case 'elastic':
      return <path d="M7 5h10c2 0 3 1.7 3 3.7s-1.2 3.6-3 3.6H7c-2 0-3 1.7-3 3.7S5.2 20 7 20h10c2 0 3-1.7 3-3.7s-1.2-3.6-3-3.6H7c-2 0-3-1.7-3-3.7S5.2 5 7 5Z" />;
    case 'endurance':
      return <path d="M12 20s-7-4.2-8.5-8.2C2.3 8.6 4.2 6 7.3 6c1.8 0 3.3 1 4.7 2.6C13.4 7 14.9 6 16.7 6c3.1 0 5 2.6 3.8 5.8C19 15.8 12 20 12 20ZM4 13h3l1.5-3 2.5 6 2-4h7" />;
    case 'fear':
      return <path d="M12 3.5 19 6v5.3c0 4.4-2.8 7.8-7 9.2-4.2-1.4-7-4.8-7-9.2V6l7-2.5Zm-2.6 8.4 1.8 1.8 3.6-3.8" />;
    case 'favorite':
      return <path d="M12 20s-7-4.2-8.5-8.1C2.2 8.5 4.2 5.5 7.4 5.5c1.8 0 3.2 1 4.6 2.6 1.4-1.6 2.8-2.6 4.6-2.6 3.2 0 5.2 3 3.9 6.4C19 15.8 12 20 12 20Z" />;
    case 'finger':
      return <path d="M7 20V8.5a1.5 1.5 0 0 1 3 0V14m0-5.5v-2a1.5 1.5 0 0 1 3 0V14m0-4.5v-1a1.5 1.5 0 0 1 3 0V15m0-3.5a1.5 1.5 0 0 1 3 0V15c0 3-2 5-5 5H7Z" />;
    case 'floor':
      return <path d="M4 17h16M6 14h12l-2.2-6H8.2L6 14Z" />;
    case 'focus':
      return <path d="M12 5v2m0 10v2M5 12h2m10 0h2M7.8 7.8l1.4 1.4m5.6 5.6 1.4 1.4m0-8.4-1.4 1.4m-5.6 5.6-1.4 1.4M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z" />;
    case 'footwork':
      return <path d="M7 5c2.6.7 4.1 2.5 4.1 5.2v4c0 2-1.2 3.3-3.2 3.6l-2.6.4c-1.6.2-2.5-1.6-1.4-2.8l2.4-2.6c.8-.8 1.1-1.8.9-2.9l-.8-3.7C6.3 5.5 6.5 5.1 7 5Zm8.6 2.6c2.1.6 3.3 2.1 3.3 4.3v2.8c0 1.6-1 2.7-2.6 3l-1.9.3c-1.3.2-2.1-1.3-1.1-2.3l1.8-2c.6-.7.8-1.4.7-2.3l-.6-2.9c-.1-.6 0-.9.4-.9Z" />;
    case 'hangboard':
      return <path d="M5.2 7.2c.4-1.6 1.6-2.5 3.5-2.5h6.6c1.9 0 3.1.9 3.5 2.5l.7 5c.3 2-1 3.6-3 3.6H7c-2 0-3.3-1.6-3-3.6l1.2-5Zm2.1 2h3.2m3 0h3.2M7.3 12.2h2.2m2 0h1m2 0h2.2" />;
    case 'help':
      return <path d="M9.2 9a2.9 2.9 0 0 1 5.6.9c0 2.5-2.8 2.6-2.8 5m0 2.2v.1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />;
    case 'kettlebell':
      return <path d="M9 9V7a3 3 0 0 1 6 0v2m-7 1h8c2 1.3 3 3.1 3 5.2A5.8 5.8 0 0 1 13.2 21h-2.4A5.8 5.8 0 0 1 5 15.2C5 13.1 6 11.3 8 10Z" />;
    case 'levelBeginner':
      return levelBars(1);
    case 'levelIntermediate':
      return levelBars(2);
    case 'levelAdvanced':
      return levelBars(3);
    case 'mobility':
      return <path d="M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 .5v5.2m0 0-4.2 2.2m4.2-2.2 4.2 2.2M7.8 12.9 3.5 19m12.7-6.1 4.3 6.1M3 19h7m4 0h7M9.4 9.1 6.7 7.3m8 1.8 2.6-1.8" />;
    case 'moon':
      return <path d="M20 15.5A8.4 8.4 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />;
    case 'movement':
      return <path d="M11 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm1 1.5 4 2.5 3-2M12 6.5 8.5 10 6 15m6-8.5 1.5 6L17 20m-7-7.5L5 20m5.5-8 4.5 1.5" />;
    case 'noEquipment':
      return <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.6 5.6l12.8 12.8" />;
    case 'opposition':
      return <path d="M7 7h10M7 17h10M7 7l4 5-4 5m10-10-4 5 4 5" />;
    case 'pause':
      return <path d="M8 6h3v12H8V6Zm5 0h3v12h-3V6Z" fill="currentColor" stroke="none" />;
    case 'physical':
      return <path d="M14.5 5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM12 8l2.3-2 3.2 1.8m-5.5.2-2.8 4.2 3.4 1.7 2.8-3.5m-6.2 3.7-3.7 2.7m7.1-3-1.2 4.5L9 22m2.4-4.7 5.1 2.2L20 22" />;
    case 'play':
      return <path d="M8 5.5 18 12 8 18.5v-13Z" fill="currentColor" stroke="none" />;
    case 'power':
      return <path d="m13 3-7 10h5l-1 8 8-11h-5l1-7Z" />;
    case 'profile':
      return <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c1.4-3.3 3.8-5 7-5s5.6 1.7 7 5M17.5 6.5l2 2 3-4" />;
    case 'pull':
      return <path d="M5 6h14M8 6c0 6 8 6 8 0M9 12v5m6-5v5m-8 0h10" />;
    case 'push':
      return <path d="M4 16h16M7 16l3-8m7 8-3-8M9 11h6M6 19h12" />;
    case 'reading':
      return <path d="M4 6.5C6.5 5 9 5 12 7v12c-3-2-5.5-2-8-.5v-12Zm8 .5c3-2 5.5-2 8-.5v12c-2.5-1.5-5-1.5-8 .5" />;
    case 'recycle':
      return <path d="M7.2 8.2A6.2 6.2 0 0 1 17 6.9l1.2 1.1m0 0V4.6m0 3.4h-3.4M16.8 15.8A6.2 6.2 0 0 1 7 17.1L5.8 16m0 0v3.4m0-3.4h3.4" />;
    case 'route':
      return <path d="M12 3c1.8 2.8 1.8 5.8 0 9s-1.8 6.2 0 9M7.2 5.7l1 .5-.4 1.1-1.1-.2.5-1.4Zm8.8 1.7 1.2-.3.6 1-.9.8-1-.6.1-.9ZM6.5 11.5l1.3.2.3 1.1-1 .5-.9-.7.3-1.1Zm9.3 3.8 1.2-.7.9.8-.3 1.2-1.3.1-.5-1.4ZM8 17.8l1.1-.3.7.9-.5 1.1-1.2-.1-.5-.9.4-.7Z" />;
    case 'shoulder':
      return <path d="M8 9a4 4 0 0 1 8 0v2H8V9Zm-4 8c1.4-4 4-6 8-6s6.6 2 8 6M7 17v4m10-4v4m-6-7 2 2 2-2" />;
    case 'skip':
      return <path d="m5 6 7 6-7 6V6Zm8 0 7 6-7 6V6Z" fill="currentColor" stroke="none" />;
    case 'spark':
      return <path d="M12 3 14 9l6 3-6 3-2 6-2-6-6-3 6-3 2-6Z" />;
    case 'spraywall':
      return (
        <g>
          <path d="m4 20 2-16h13l-2 16H4Z" fill="currentColor" stroke="none" opacity=".18" />
          <path d="m4 20 2-16h13l-2 16H4Z" />
          <ellipse cx="8" cy="8" rx="1.5" ry=".8" transform="rotate(-25 8 8)" fill="currentColor" stroke="none" />
          <circle cx="12.8" cy="7" r="1.1" fill="currentColor" stroke="none" />
          <path d="M15.5 10c1.7-.8 2.5.4 1.4 1.5-1.1 1-2.7.7-2.4-.3.1-.5.5-.9 1-1.2Z" fill="currentColor" stroke="none" />
          <path d="m7.2 13 2.1-1.1 1.2 1.8-1.9 1.2-1.4-2.1Z" fill="currentColor" stroke="none" />
          <path d="m11 16 1.3-2 1.8 1.2-1.3 1.9L11 16Z" fill="currentColor" stroke="none" />
          <ellipse cx="16" cy="16" rx="1.4" ry=".75" transform="rotate(-30 16 16)" fill="currentColor" stroke="none" />
        </g>
      );
    case 'stop':
      return <path d="M7 7h10v10H7V7Z" fill="currentColor" stroke="none" />;
    case 'sun':
      return <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.2-6.7-1.4 1.4M6.7 17.3l-1.4 1.4m0-13.4 1.4 1.4m10.6 10.6 1.4 1.4" />;
    case 'swissBall':
      return <path d="M4 14a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm3-4h10M6 14h12M7 18h10" />;
    case 'technical':
      return <path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-4a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-4h.01" />;
    case 'timer':
      return <path d="M9 3h6m-3 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 4v4l3 2" />;
    case 'trx':
      return <path d="M12 3v5m-5 13 5-13 5 13M8 15h8M7 21h3m4 0h3" />;
    case 'vest':
      return <path d="M8 4h8l2 5v11H6V9l2-5Zm1 4h6M9 12h2m2 0h2M9 16h2m2 0h2" />;
    case 'visualize':
      return <path d="M3 12s3.5-5 9-5 9 5 9 5-3.5 5-9 5-9-5-9-5Zm6 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z" />;
    case 'wallOff':
      return <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 16V8h8v8H8Zm2-5h.01m3 2h.01M5.6 5.6l12.8 12.8" />;
    case 'warmup':
      return <path d="M7 18c2-1.2 2-3 1-5s1-5 4-7c-.7 2 .2 3.4 1.8 5 1.5 1.5 2.2 4.6-.8 7m-6 0h10" />;
    default:
      return <path d="M12 4 20 12l-8 8-8-8 8-8Z" />;
  }
}

export function AppIcon({ name, className = '', title }: AppIconProps) {
  return (
    <svg
      className={`app-icon app-icon--${name} ${className}`.trim()}
      viewBox="0 0 24 24"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
      {iconPath(name)}
    </svg>
  );
}
