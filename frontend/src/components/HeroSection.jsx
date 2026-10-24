import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Play, Users, Database, Zap, ShieldCheck, Activity } from 'lucide-react';
import heroImg from '../assets/campus-auth-hero.png';

const HeroSection = () => {
  return (
    <section className="bg-white pt-8 pb-20 px-6 md:px-12 flex flex-col items-center font-sans overflow-hidden">
      <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-16 items-center mx-auto text-center lg:text-left">
        {/* Left Side: Content Area */}
        <motion.div 
          className="flex flex-col gap-6 items-center lg:items-start"
          initial={{ opacity: 0, x: -30 }} 
          animate={{ opacity: 1, x: 0 }} 
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full w-fit shadow-sm">
            <span className="flex items-center justify-center">🛡️</span>
            <span className="text-sm font-medium text-gray-900">
              Secure Campus. <span className="text-[#7C4DFF]">Unified Identity.</span>
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.2] text-gray-900 tracking-tight">
            <span className="whitespace-nowrap">Campus Authentication.</span><br />
            Simplify <span className="bg-gradient-to-br from-[#7C4DFF] to-[#9B6DFF] text-transparent bg-clip-text">Data Access.</span>
          </h1>

          <p className="text-base text-gray-500 leading-relaxed max-w-lg mx-auto lg:mx-0">
            CampusAuth provides a secure, centralized platform where student data is registered once and shared safely with approved campus applications.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-2 w-full sm:w-auto justify-center lg:justify-start">
            <Link 
              to="/login"
              className="bg-[#7C4DFF] hover:bg-[#9B6DFF] hover:-translate-y-0.5 text-white px-7 py-3.5 rounded-xl font-semibold text-base shadow-[0_10px_30px_rgba(124,77,255,0.2)] hover:shadow-[0_12px_35px_rgba(124,77,255,0.3)] transition-all flex items-center justify-center gap-2.5 w-full sm:w-auto"
            >
              Get Started
              <ArrowRight size={18} />
            </Link>
            <button className="bg-white hover:bg-[#F5F0FF] hover:-translate-y-0.5 border border-[#7C4DFF] text-[#7C4DFF] px-7 py-3.5 rounded-xl font-semibold text-base transition-all flex items-center justify-center gap-2.5 w-full sm:w-auto">
              Explore APIs
              <Play size={16} fill="currentColor" />
            </button>
          </div>
        </motion.div>

        {/* Right Side: Premium Illustration */}
        <div className="relative flex justify-center items-center order-first lg:order-none w-full">
          <motion.div 
            className="w-full flex justify-center lg:justify-end"
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <motion.img 
              src={heroImg} 
              alt="CampusAuth Illustration" 
              className="w-full h-auto max-w-[700px] lg:max-w-[760px] drop-shadow-[0_20px_50px_rgba(0,0,0,0.05)]"
              animate={{ y: [0, -10, 0] }} 
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }} 
            />
          </motion.div>
        </div>
      </div>

      {/* Bottom: Stats Strip */}
      <motion.div 
        className="w-full max-w-[1200px] bg-white border border-gray-200 rounded-2xl py-6 px-6 lg:px-10 mt-10 lg:mt-14 flex flex-col lg:flex-row justify-center items-start lg:items-center gap-8 lg:gap-10 shadow-[0_8px_30px_rgba(0,0,0,0.04)] mx-auto"
        initial={{ opacity: 0, y: 30 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: 0.4, duration: 0.8 }}
      >
        <div className="flex items-center gap-3">
          <div className="text-[#7C4DFF] flex items-center justify-center">
            <Users size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 m-0 leading-none">10k+</h3>
            <p className="text-xs text-gray-500 mt-1 mb-0">Students</p>
          </div>
        </div>

        <div className="hidden lg:block w-[1px] h-[35px] bg-gray-200"></div>

        <div className="flex items-center gap-3">
          <div className="text-[#7C4DFF] flex items-center justify-center">
            <Database size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 m-0 leading-none">50+</h3>
            <p className="text-xs text-gray-500 mt-1 mb-0">Client Apps</p>
          </div>
        </div>

        <div className="hidden lg:block w-[1px] h-[35px] bg-gray-200"></div>

        <div className="flex items-center gap-3">
          <div className="text-[#7C4DFF] flex items-center justify-center">
            <Zap size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 m-0 leading-none">100k+</h3>
            <p className="text-xs text-gray-500 mt-1 mb-0">API Requests</p>
          </div>
        </div>

        <div className="hidden lg:block w-[1px] h-[35px] bg-gray-200"></div>

        <div className="flex items-center gap-3">
          <div className="text-[#7C4DFF] flex items-center justify-center">
            <Activity size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 m-0 leading-none">99.9%</h3>
            <p className="text-xs text-gray-500 mt-1 mb-0">Uptime SLA</p>
          </div>
        </div>

        <div className="hidden lg:block w-[1px] h-[35px] bg-gray-200"></div>

        {/* Security Trust Block */}
        <div className="flex items-center gap-3 max-w-[320px] w-full lg:w-auto">
          <div className="w-10 h-10 bg-[#F5F0FF] text-[#7C4DFF] rounded-xl flex items-center justify-center shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 m-0">Secure. Validated. Encrypted.</h4>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">Built with bank-grade security and HMAC validation to protect student data.</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
