'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { StoreProvider } from '@/lib/store';

const LINKS = [
  ['/', 'Today'],
  ['/roadmap', 'Roadmap'],
  ['/revision', 'Revision'],
  ['/history', 'History'],
  ['/progress', 'Progress'],
  ['/settings', 'Settings'],
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <StoreProvider>
      <div className="shell">
        <nav className="side">
          <div className="brand">LLD Daily</div>
          {LINKS.map(link => {
            const active = link[0] === '/' ? path === '/' : path.startsWith(link[0]);
            return (
              <Link key={link[0]} href={link[0]} className={'navlink' + (active ? ' on' : '')}>{link[1]}</Link>
            );
          })}
        </nav>
        <div className="main"><div className="wrap">{children}</div></div>
      </div>
    </StoreProvider>
  );
}
