import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface FeatureImportanceChartProps {
  importances: Record<string, number>;
}

export const FeatureImportanceChart: React.FC<FeatureImportanceChartProps> = ({ importances }) => {
  const data = Object.entries(importances || {}).map(([name, value]) => ({
    name,
    importance: value,
  }));

  const colors = ['#06b6d4', '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b'];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 10, right: 30, left: 140, bottom: 5 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            unit="%"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#334155' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#e2e8f0', fontSize: 11 }}
            axisLine={{ stroke: '#334155' }}
            width={130}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0c1017',
              borderColor: '#334155',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(val: number) => [`${val.toFixed(1)}%`, 'Relative Weight']}
          />
          <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
