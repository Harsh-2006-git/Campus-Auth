import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Fingerprint, LockKeyhole, RefreshCw, Layers, CheckCircle } from 'lucide-react';
import HeroSection from '../components/HeroSection';
import Footer from '../components/Footer';

const FeatureCard = ({ icon: Icon, title, description, delay }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ delay, duration: 0.5 }}
    className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group"
  >
    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all">
      <Icon size={28} />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
    <p className="text-gray-500 leading-relaxed text-sm">{description}</p>
  </motion.div>
);

const LandingPage = () => {
    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            {/* Hero Section */}
            <HeroSection />

            {/* Core Features Section */}
            <section className="py-24 px-6 md:px-12 bg-gray-50">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <h2 className="text-indigo-600 font-semibold tracking-wide uppercase text-sm mb-3">Why CampusAuth?</h2>
                        <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">A single source of truth for your entire campus</h3>
                        <p className="text-gray-500 text-lg">
                            Eliminate data silos. Our centralized architecture ensures student identity and data are perfectly synced across all campus applications.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <FeatureCard 
                            icon={Fingerprint}
                            title="Single Sign-On (SSO)"
                            description="Students log in once and gain instant access to all connected campus services, from hostel management to the library."
                            delay={0.1}
                        />
                        <FeatureCard 
                            icon={LockKeyhole}
                            title="HMAC Security"
                            description="Bank-grade encryption and payload validation ensure that sensitive student data is only shared with authorized clients."
                            delay={0.2}
                        />
                        <FeatureCard 
                            icon={RefreshCw}
                            title="Real-Time Sync"
                            description="When a student's profile is updated centrally, the changes instantly propagate to every connected application."
                            delay={0.3}
                        />
                    </div>
                </div>
            </section>

            {/* Integration Steps Section */}
            <section className="py-24 px-6 md:px-12 bg-white border-t border-gray-100">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <h2 className="text-indigo-600 font-semibold tracking-wide uppercase text-sm mb-3">For Developers</h2>
                        <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-8">Seamless API Integration</h3>
                        
                        <div className="space-y-6">
                            {[
                                { title: "Register your Application", desc: "Get an API key and Secret via the Admin Dashboard." },
                                { title: "Implement HMAC Signing", desc: "Securely sign requests to our backend-to-backend API." },
                                { title: "Fetch Student Data", desc: "Retrieve validated profiles directly into your app's database." }
                            ].map((step, index) => (
                                <div key={index} className="flex gap-4">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                                        {index + 1}
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-gray-900 mb-1">{step.title}</h4>
                                        <p className="text-gray-500 text-sm">{step.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="bg-gray-900 rounded-2xl p-8 shadow-2xl overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                        <div className="flex gap-2 mb-6">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        </div>
                        <pre className="text-gray-300 text-sm font-mono overflow-x-auto">
                            <code>
<span className="text-purple-400">const</span> signature = crypto{'\n'}
  .<span className="text-blue-400">createHmac</span>(<span className="text-green-400">'sha256'</span>, clientSecret){'\n'}
  .<span className="text-blue-400">update</span>(payload){'\n'}
  .<span className="text-blue-400">digest</span>(<span className="text-green-400">'hex'</span>);{'\n'}
{'\n'}
<span className="text-purple-400">const</span> response = <span className="text-purple-400">await</span> <span className="text-blue-400">fetch</span>(<span className="text-green-400">'/api/students'</span>, {'{'}{'\n'}
  headers: {'{'}{'\n'}
    <span className="text-green-400">'x-api-key'</span>: clientId,{'\n'}
    <span className="text-green-400">'x-signature'</span>: signature{'\n'}
  {'}'}{'\n'}
{'}'});
                            </code>
                        </pre>
                    </div>
                </div>
            </section>

        </div>
    );
};

export default LandingPage;
