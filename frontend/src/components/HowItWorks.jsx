import React from 'react';
import { motion as Motion } from 'framer-motion';
import { Mail, Wifi, Laptop, Check, ArrowRight } from 'lucide-react';

const steps = [
  {
    number: 1,
    icon: Mail,
    title: 'Verify Your Email',
    description: 'Register using your MITS institute email and complete verification.',
    isSuccess: false,
  },
  {
    number: 2,
    icon: Wifi,
    title: 'Generate Wi-Fi Credentials',
    description: 'Get your unique Wi-Fi username and password.',
    isSuccess: false,
  },
  {
    number: 3,
    icon: Laptop,
    title: 'Connect & Login',
    description: 'Connect to the college Wi-Fi network and use your credentials to authenticate.',
    isSuccess: false,
  },
  {
    number: 4,
    icon: Check,
    title: 'Enjoy Internet Access',
    description: 'Browse, study, and stay connected securely.',
    isSuccess: true,
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <Motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-12 sm:mb-14"
        >
          <div className="inline-flex items-center gap-3 mb-2">
            <span className="h-px w-8 bg-[#D8CCF8]" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#64748B]">
              How It Works
            </span>
            <span className="h-px w-8 bg-[#D8CCF8]" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            Get Connected in{' '}
            <span className="bg-gradient-to-r from-[#6938EF] to-[#8B5CF6] bg-clip-text text-transparent">
              4 Simple Steps
            </span>
          </h2>
        </Motion.div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-4 relative">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="relative flex flex-col items-center text-center group px-3"
              >
                {/* Connector Arrow on Desktop */}
                {index < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center absolute top-11 -right-3 z-10 text-[#8B5CF6]/60"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}

                {/* Number Pill + Icon Circle */}
                <div className="relative mb-5">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-7 h-7 rounded-full bg-[#6938EF] text-white text-xs font-bold flex items-center justify-center shadow-md shadow-[#6938EF]/25">
                    {step.number}
                  </span>

                  <div
                    className={`w-20 h-20 rounded-full border flex items-center justify-center transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg ${
                      step.isSuccess
                        ? 'bg-[#F5F1FF] border-[#E9E5F5] group-hover:shadow-[#22C55E]/15'
                        : 'bg-[#F5F1FF] border-[#E9E5F5] text-[#6938EF] group-hover:shadow-[#6938EF]/15'
                    }`}
                  >
                    {step.isSuccess ? (
                      <div className="w-10 h-10 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5 stroke-[2.75]" />
                      </div>
                    ) : (
                      <Icon className="w-8 h-8 text-[#6938EF]" />
                    )}
                  </div>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[#111827] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed max-w-[240px]">
                  {step.description}
                </p>
              </Motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
