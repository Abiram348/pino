'use client'

import { motion } from 'framer-motion'
import { ComponentType } from 'react'

interface Feature {
  icon: ComponentType<{ className?: string }>
  title: string
  description: string
  color: 'primary' | 'secondary' | 'success' | 'danger'
}

interface FeatureCardProps {
  feature: Feature
}

export function FeatureCard({ feature }: FeatureCardProps) {
  const { icon: Icon, title, description, color } = feature

  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600 border-primary-200',
    secondary: 'bg-secondary-50 text-secondary-600 border-secondary-200',
    success: 'bg-success-50 text-success-600 border-success-200',
    danger: 'bg-danger-50 text-danger-600 border-danger-200'
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="card p-6 hover:shadow-md transition-all duration-300"
    >
      <div className="flex items-start space-x-4">
        <div className={`flex-shrink-0 w-12 h-12 rounded-lg border-2 ${colorClasses[color]} flex items-center justify-center`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {title}
          </h3>
          <p className="text-gray-600 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </motion.div>
  )
}
