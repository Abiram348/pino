'use client'

import { motion } from 'framer-motion'
import { ComponentType } from 'react'

interface Stat {
  label: string
  value: string
  icon: ComponentType<{ className?: string }>
}

interface StatsCardProps {
  stat: Stat
}

export function StatsCard({ stat }: StatsCardProps) {
  const { icon: Icon, label, value } = stat

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="text-center p-4"
    >
      <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-3">
        <Icon className="w-6 h-6 text-primary-600" />
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">
        {value}
      </div>
      <div className="text-sm text-gray-600">
        {label}
      </div>
    </motion.div>
  )
}
