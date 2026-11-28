import { FaWhatsapp, FaFacebookMessenger, FaViber } from 'react-icons/fa6';

const icons = {
  whatsapp: FaWhatsapp,
  messenger: FaFacebookMessenger,
  viber: FaViber,
};

export default function SocialIcon({ type }) {
  const Icon = icons[type];
  return Icon ? <Icon aria-hidden="true" /> : null;
}