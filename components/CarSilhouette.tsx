import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface CarSilhouetteProps {
  width?: number;
  height?: number;
  color?: string;
}

export function CarSilhouette({ width = 40, height = 20, color = '#0D5D2E' }: CarSilhouetteProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 40 20" fill="none">
      {/* Corps voiture (forme simple) */}
      <Path
        d="M4 14 L6 10 L12 8 L28 8 L34 10 L36 14 L36 16 L4 16 Z"
        fill={color}
      />
      {/* Cabine */}
      <Path
        d="M14 8 L14 6 L26 6 L26 8 Z"
        fill={color}
      />
      {/* Roue gauche */}
      <Circle cx={10} cy={16} r={3} fill={color} />
      {/* Roue droite */}
      <Circle cx={30} cy={16} r={3} fill={color} />
    </Svg>
  );
}
