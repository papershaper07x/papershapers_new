import { SiteFooter, SiteHeader } from '../../components/SiteChrome';
import PromotionWorkspace from './workspace';
import './promotions.css';

export const metadata = { title: 'Local promotions | Nearby', description: 'Plan a local campaign and explore sample distribution services.' };
export default function PromotionsPage() {
  return <main className="portal-page local-page"><SiteHeader portal="marketplace"/><PromotionWorkspace/><SiteFooter portal="marketplace"/></main>;
}
