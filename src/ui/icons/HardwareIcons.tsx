import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const SyncBoxLogoMark: React.FC<{ size?: number; accentColor?: string; coreColor?: string }> = ({
  size = 28,
  accentColor = '#00E5FF',
  coreColor = '#F1F5F9',
}) => (
  <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    {/* Top LED edge */}
    <Line x1="6" y1="3" x2="22" y2="3" stroke={accentColor} strokeWidth={2.5} strokeLinecap="round" />
    {/* Right LED edge */}
    <Line x1="25" y1="6" x2="25" y2="22" stroke="#A855F7" strokeWidth={2.5} strokeLinecap="round" />
    {/* Bottom LED edge */}
    <Line x1="6" y1="25" x2="22" y2="25" stroke="#F59E0B" strokeWidth={2.5} strokeLinecap="round" />
    {/* Left LED edge */}
    <Line x1="3" y1="6" x2="3" y2="22" stroke="#10B981" strokeWidth={2.5} strokeLinecap="round" />
    {/* Inner processor die */}
    <Rect x="9" y="9" width="10" height="10" rx="2.5" stroke={coreColor} strokeWidth={1.8} />
    <Circle cx="14" cy="14" r="1.8" fill={accentColor} />
  </Svg>
);

export const DashboardIcon: React.FC<IconProps> = ({
  size = 20,
  color = '#94A3B8',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="8" height="9" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="13" y="3" width="8" height="5" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="13" y="10" width="8" height="11" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="3" y="14" width="8" height="7" rx="2" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const DeviceChipIcon: React.FC<IconProps> = ({
  size = 20,
  color = '#94A3B8',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6" y="6" width="12" height="12" rx="2.5" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke={color} strokeWidth={1.5} />
    <Line x1="9" y1="2.5" x2="9" y2="6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="15" y1="2.5" x2="15" y2="6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="9" y1="18" x2="9" y2="21.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="15" y1="18" x2="15" y2="21.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="2.5" y1="9" x2="6" y2="9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="2.5" y1="15" x2="6" y2="15" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="18" y1="9" x2="21.5" y2="9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="18" y1="15" x2="21.5" y2="15" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const CaptureScreenIcon: React.FC<IconProps> = ({
  size = 20,
  color = '#94A3B8',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <Circle cx="12" cy="12" r="3.5" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const EdgeFrameIcon: React.FC<IconProps> = ({
  size = 20,
  color = '#94A3B8',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="6" y1="3.5" x2="18" y2="3.5" stroke={color} strokeWidth={strokeWidth + 0.4} strokeLinecap="round" />
    <Line x1="6" y1="20.5" x2="18" y2="20.5" stroke={color} strokeWidth={strokeWidth + 0.4} strokeLinecap="round" />
    <Line x1="3.5" y1="6.5" x2="3.5" y2="17.5" stroke={color} strokeWidth={strokeWidth + 0.4} strokeLinecap="round" />
    <Line x1="20.5" y1="6.5" x2="20.5" y2="17.5" stroke={color} strokeWidth={strokeWidth + 0.4} strokeLinecap="round" />
    <Rect x="7.5" y="7.5" width="9" height="9" rx="1.5" stroke={color} strokeWidth={1.4} strokeDasharray="2 2" />
  </Svg>
);

export const SettingsGearIcon: React.FC<IconProps> = ({
  size = 20,
  color = '#94A3B8',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="4" y1="6" x2="20" y2="6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="9" cy="6" r="2.3" fill="#090C12" stroke={color} strokeWidth={strokeWidth} />
    <Line x1="4" y1="12" x2="20" y2="12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="15" cy="12" r="2.3" fill="#090C12" stroke={color} strokeWidth={strokeWidth} />
    <Line x1="4" y1="18" x2="20" y2="18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="10" cy="18" r="2.3" fill="#090C12" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const UsbIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#00E5FF',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="12" y1="3" x2="12" y2="19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M9.5 5.5L12 3l2.5 2.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="20" r="2" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 14l-5-3V8" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="7" cy="7" r="1.5" fill={color} />
    <Path d="M12 12l5-3V7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Rect x="15.5" y="4.5" width="3" height="3" rx="0.6" fill={color} />
  </Svg>
);

export const WifiIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#00E5FF',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M2.5 9a15 15 0 0 1 19 0" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M6 12.8a10 10 0 0 1 12 0" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M9.5 16.5a5 5 0 0 1 5 0" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="12" cy="19.5" r="1.5" fill={color} />
  </Svg>
);

export const PlaySignalIcon: React.FC<IconProps> = ({ size = 18, color = '#04131A' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 5.5v13l11-6.5-11-6.5z" fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
  </Svg>
);

export const StopSquareIcon: React.FC<IconProps> = ({ size = 18, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6.5" y="6.5" width="11" height="11" rx="2" fill={color} />
  </Svg>
);

export const PulseWaveIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#10B981',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 12h4l2.5-6 4 12 3-8 2 2h4.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const RefreshScanIcon: React.FC<IconProps> = ({
  size = 17,
  color = '#00E5FF',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const AlertTriangleIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#F59E0B',
  strokeWidth = 1.9,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <Line x1="12" y1="9" x2="12" y2="13.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="12" cy="17" r="1" fill={color} />
  </Svg>
);
