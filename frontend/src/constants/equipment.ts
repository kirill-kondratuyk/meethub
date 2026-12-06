import { createElement } from 'react';
import type { ReactElement } from 'react';
import EditNoteIcon from '@mui/icons-material/EditNote';
import KeyboardVoiceIcon from '@mui/icons-material/KeyboardVoice';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import PresentToAllIcon from '@mui/icons-material/PresentToAll';
import TvIcon from '@mui/icons-material/Tv';
import VideoCameraBackIcon from '@mui/icons-material/VideoCameraBack';
import WifiIcon from '@mui/icons-material/Wifi';

export const AVAILABLE_EQUIPMENT: string[] = [
  'Белая доска',
  'Wi-Fi',
  'Проектор',
  'Видеосвязь',
  'Телевизор',
  'Конференц-телефон',
  'Микрофон',
];

const iconProps = { fontSize: 'small' as const, color: 'primary' as const };

export const getEquipmentIcon = (equipment: string): ReactElement | null => {
  switch (equipment) {
    case 'Белая доска':
      return createElement(EditNoteIcon, iconProps);
    case 'Wi-Fi':
      return createElement(WifiIcon, iconProps);
    case 'Проектор':
      return createElement(PresentToAllIcon, iconProps);
    case 'Видеосвязь':
      return createElement(VideoCameraBackIcon, iconProps);
    case 'Телевизор':
      return createElement(TvIcon, iconProps);
    case 'Конференц-телефон':
      return createElement(PhoneInTalkIcon, iconProps);
    case 'Микрофон':
      return createElement(KeyboardVoiceIcon, iconProps);
    default:
      return null;
  }
};
