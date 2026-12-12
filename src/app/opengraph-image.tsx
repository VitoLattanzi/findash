import { renderFinDashOgImage } from '@/lib/ogCard';

export const alt = 'FinDash — Terminal Financiera en Tiempo Real';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderFinDashOgImage();
}
