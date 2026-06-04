import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Jan', roi: 4000 },
  { name: 'Feb', roi: 3000 },
  { name: 'Mar', roi: 2000 },
  { name: 'Apr', roi: 2780 },
  { name: 'May', roi: 1890 },
  { name: 'Jun', roi: 2390 },
];

export default function ROIChartPanel() {
  return (
    <div className="bg-navy-800/50 backdrop-blur-md border border-white/10 rounded-3xl p-8">
      <h3 className="text-xl font-heading font-black text-white mb-6">Sponsor ROI Metrics</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={{ backgroundColor: '#0A192F', borderColor: '#3B82F6' }} />
            <Area type="monotone" dataKey="roi" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
