import { ElementType } from 'react'

interface FeatureProps {
  feature: {
    title: string;
    description: string;
    icon: ElementType;
    // Matching the colors used in your HomePage array
    color: 'primary' | 'success' | 'secondary';
  }
}

export function FeatureCard({ feature }: FeatureProps) {
  const Icon = feature.icon
  
  // Define specific Tailwind colors for each variant to match the theme
  const colors = {
    primary: 'bg-indigo-50 text-indigo-600',   // Indigo for Primary
    success: 'bg-emerald-50 text-emerald-600', // Emerald for Real-time/Success
    secondary: 'bg-blue-50 text-blue-600'      // Blue for Secondary/Global
  }

  const colorClass = colors[feature.color] || colors.primary

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col items-start hover:shadow-md hover:border-indigo-100 transition-all duration-300">
      <div className={`p-4 rounded-xl ${colorClass} mb-6`}>
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-3">
        {feature.title}
      </h3>
      <p className="text-slate-600 leading-relaxed">
        {feature.description}
      </p>
    </div>
  )
}