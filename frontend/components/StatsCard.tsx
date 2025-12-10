import { ElementType } from 'react'

interface StatProps {
  stat: {
    label: string;
    value: string;
    icon: ElementType;
  }
}

export function StatsCard({ stat }: StatProps) {
  const Icon = stat.icon
  
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">{stat.label}</p>
          <p className="text-xl font-bold text-slate-900">{stat.value}</p>
        </div>
      </div>
    </div>
  )
}