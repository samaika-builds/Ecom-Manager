import React from 'react';
import type { GearSnapshot } from '../types';

interface TrendChartProps {
  snapshots: GearSnapshot[];
}

export const TrendChart: React.FC<TrendChartProps> = ({ snapshots }) => {
  if (snapshots.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-[#7C6D5E]">
        Save at least one snapshot to plot progression toward optimum.
      </div>
    );
  }

  const width = 760;
  const height = 260;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const avgOptimum = Math.round(
    snapshots[snapshots.length - 1]
      ? (snapshots[snapshots.length - 1].listingOptimum +
          snapshots[snapshots.length - 1].pricingOptimum +
          snapshots[snapshots.length - 1].inventoryOptimum +
          snapshots[snapshots.length - 1].adsOptimum) /
          4
      : 91
  );

  const xFor = (i: number) =>
    snapshots.length === 1 ? padL + plotW / 2 : padL + (i / (snapshots.length - 1)) * plotW;
  const yFor = (val: number) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const makeLine = (getter: (s: GearSnapshot) => number) =>
    snapshots
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(getter(s)).toFixed(1)}`)
      .join(' ');

  const series = [
    { key: 'listing', label: 'Listing', color: '#355C70', get: (s: GearSnapshot) => s.listingScore },
    { key: 'pricing', label: 'Pricing', color: '#3B6B4C', get: (s: GearSnapshot) => s.pricingScore },
    { key: 'inventory', label: 'Inventory', color: '#B5761E', get: (s: GearSnapshot) => s.inventoryScore },
    { key: 'ads', label: 'Ads', color: '#7A4E61', get: (s: GearSnapshot) => s.adsScore },
  ];

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Historical trend chart comparing all 4 gears against the optimum target"
      >
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={padL}
              y1={yFor(tick)}
              x2={width - padR}
              y2={yFor(tick)}
              stroke="#E8E0D1"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={yFor(tick) + 4}
              textAnchor="end"
              fill="#7C6D5E"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              {tick}
            </text>
          </g>
        ))}

        {/* Average Optimum Benchmark Line */}
        <line
          x1={padL}
          y1={yFor(avgOptimum)}
          x2={width - padR}
          y2={yFor(avgOptimum)}
          stroke="#2B231D"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - padR}
          y={yFor(avgOptimum) - 6}
          textAnchor="end"
          fill="#2B231D"
          fontSize="10"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          Optimum avg ({avgOptimum})
        </text>

        {/* Gear Trend Lines */}
        {series.map((line) => (
          <g key={line.key}>
            <path
              d={makeLine(line.get)}
              fill="none"
              stroke={line.color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {snapshots.map((snap, i) => (
              <circle
                key={`${line.key}-${snap.id}`}
                cx={xFor(i)}
                cy={yFor(line.get(snap))}
                r="3.2"
                fill={line.color}
                stroke="#FFFDF9"
                strokeWidth="1.5"
              />
            ))}
          </g>
        ))}

        {/* X Axis Labels */}
        {snapshots.map((snap, i) => (
          <text
            key={snap.id}
            x={xFor(i)}
            y={height - 10}
            textAnchor="middle"
            fill="#7C6D5E"
            fontSize="10.5"
            fontFamily="DM Sans, sans-serif"
          >
            {snap.dateLabel || snap.label}
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center gap-5 pt-3 border-t border-[#E2D8C7] text-xs text-[#5C4E41]">
        {series.map((line) => (
          <span key={line.key} className="flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-1 rounded-full"
              style={{ backgroundColor: line.color }}
            />
            {line.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-0 border-t-2 border-dashed border-[#2B231D]" />
          Optimum benchmark
        </span>
      </div>
    </div>
  );
};
