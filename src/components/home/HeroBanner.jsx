import { Leaf, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { useNavigate } from 'react-router-dom';

export const HeroBanner = ({ onShareClick }) => {
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden rounded-3xl bg-slate-900 mb-8 border border-slate-800 isolate shadow-xl">
      {/* Animated Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-eco-500/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob"></div>
        <div className="absolute top-[20%] right-[-10%] w-80 h-80 bg-earth-500/20 rounded-full mix-blend-screen filter blur-[80px] animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-80 h-80 bg-blue-500/20 rounded-full mix-blend-screen filter blur-[90px] animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative px-6 py-10 sm:py-14 md:px-10 z-10 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white text-xs font-semibold mb-4 animate-in slide-in-from-bottom-3 duration-500 fill-mode-both">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Pune &amp; Pimpri-Chinchwad Environmental Action</span>
        </div>
        
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-4 animate-in slide-in-from-bottom-4 duration-600 delay-100 fill-mode-both max-w-2xl">
          NisargConnect
          <span className="block text-xl sm:text-2xl md:text-3xl font-semibold text-emerald-400 mt-1">
            Connect. Care. Create Change.
          </span>
        </h1>
        
        <p className="text-sm sm:text-base text-slate-300 max-w-xl mb-6 leading-relaxed animate-in slide-in-from-bottom-5 duration-600 delay-150 fill-mode-both">
          Real-time neighborhood environmental intelligence, citizen-verified field reports, and collective sustainability challenges across Maharashtra.
        </p>

        <p className="text-xs text-eco-200/90 italic mb-8 animate-in slide-in-from-bottom-5 duration-600 delay-200 fill-mode-both">
          &ldquo;निसर्गासाठी एकत्र येऊया&rdquo; &mdash; Let&apos;s come together for nature.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto animate-in slide-in-from-bottom-6 duration-700 delay-250 fill-mode-both">
          <Button 
            onClick={() => navigate('/pulse')}
            className="h-11 px-5 bg-eco-600 hover:bg-eco-500 text-white font-semibold shadow-md shadow-eco-950/30 border-none flex items-center justify-center gap-2 rounded-xl"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
            </span>
            <span>Nisarg Pulse Dashboard</span>
          </Button>

          <Button 
            onClick={onShareClick}
            className="h-11 px-5 bg-white/10 hover:bg-white/20 text-white font-medium backdrop-blur-md border border-white/20 rounded-xl"
          >
            Post Community Update
          </Button>

          <Button 
            variant="ghost"
            onClick={() => navigate('/challenges')}
            className="h-11 px-4 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl text-xs sm:text-sm"
          >
            Eco Challenges
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </div>
      </div>
      
      {/* Decorative floating elements */}
      <Leaf className="absolute top-12 left-10 w-8 h-8 text-eco-500/30 -rotate-45 animate-float hidden md:block pointer-events-none" />
      <Leaf className="absolute bottom-16 right-16 w-12 h-12 text-earth-500/30 rotate-45 animate-float-delayed hidden md:block pointer-events-none" />
    </div>
  );
};
