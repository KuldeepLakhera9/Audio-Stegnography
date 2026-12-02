import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';

interface FeatureImportanceChartProps {
  importances: Record<string, number>;
}

export const FeatureImportanceChart: React.FC<FeatureImportanceChartProps> = ({ importances }) => {
  const data = Object.entries(importances || {}).map(([name, value]) => ({
    name,
    importance: value,
  }));

  const colors = ['#0f766e', '#059669', '#0284c7', '#4f46e5', '#d97706'];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={200}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            unit="%"
            tick={{ fill: '#475569', fontSize: 11 }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#0f172a', fontSize: 11, fontWeight: 500 }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
            width={165}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              borderColor: '#cbd5e1',
              borderRadius: '10px',
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
              fontSize: '12px',
              color: '#0f172a',
            }}
            formatter={(val: number) => [`${val.toFixed(1)}%`, 'Discrimination Weight']}
          />
          <Bar dataKey="importance" radius={[0, 6, 6, 0]} barSize={20}>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
