import Badge from './Badge';
import { ORDER_STATUS_META, QUALITY_STATUS_META } from '../../utils/constants';

export default function StatusBadge({ status, kind = 'order' }) {
  const dict = kind === 'quality' ? QUALITY_STATUS_META : ORDER_STATUS_META;
  const meta = dict[status] || { label: status, color: 'slate' };
  return <Badge tone={meta.color}>{meta.label}</Badge>;
}
