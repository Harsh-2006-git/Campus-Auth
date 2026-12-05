import React from 'react';
import { motion as Motion } from 'framer-motion';
import { Users, Database, Zap, Activity, ShieldCheck } from 'lucide-react';

const defaultStats = [
  {
    icon: Users,
    value: '10k+',
    label: 'Students',
  },
  {
    icon: Database,
    value: '50+',
    label: 'Client Apps',
  },
  {
    icon: Zap,
    value: '100k+',
    label: 'API Requests',
  },
  {
    icon: Activity,
    value: '99.9%',
    label: 'System SLA',
  },
];

export default function StatisticsSection({ stats = defaultStats }) {
  return (
    <section className="relative z-20 px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8">
      <div className="max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-2xl border border-[#E9E5F5] shadow-[0_14px_40px_-12px_rgba(105,56,239,0.12)] px-6 py-5 lg:px-8 lg:py-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.45fr] gap-5 lg:gap-0 items-center">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className={`flex items-center gap-3.5 lg:px-5 ${
                    idx !== 0 ? 'lg:border-l lg:border-[#E9E5F5]' : 'lg:pl-1'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-[#F5F1FF] border border-[#E9E5F5] text-[#6938EF] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl sm:text-2xl font-bold text-[#111827] leading-none tracking-tight">
                      {stat.value}
                    </p>
                    <p className="text-xs font-medium text-[#64748B] mt-1">
                      {stat.label}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Security Trust Block */}
            <div className="sm:col-span-2 lg:col-span-1 flex items-start sm:items-center gap-3.5 pt-4 sm:pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E9E5F5] lg:pl-6">
              <div className="w-11 h-11 rounded-xl bg-[#F5F1FF] border border-[#E9E5F5] text-[#6938EF] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#111827] leading-snug">
                  Secure. Validated. Encrypted.
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                  Built with strong authentication, encrypted communication, and secure API validation to protect student data.
                </p>
              </div>
            </div>
          </div>
        </Motion.div>
      </div>
    </section>
  );
}
