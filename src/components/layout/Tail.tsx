import { site } from '@content/site';
import { Seal } from '@/components/ui/Seal';
import { StillToggle } from './StillToggle';

export function Tail() {
  return (
    <footer className="tail folio">
      <span className="tail__signature">
        <Seal />
        {site.name}
      </span>
      <StillToggle />
    </footer>
  );
}
