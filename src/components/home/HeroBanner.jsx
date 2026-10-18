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

      <div className="relative px-6 py-12 md:py-16 md:px-12 z-10 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white text-sm font-medium mb-6 animate-in slide-in-from-bottom-4 duration-500 fill-mode-both">
          <Sparkles className="w-4 h-4 text-eco-400" />
          <span>Join the movement</span>
        </div>
        
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6 animate-in slide-in-from-bottom-5 duration-700 delay-100 fill-mode-both">
          <span className="block mb-2">NisargConnect</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-eco-400 to-earth-400 text-3xl md:text-4xl lg:text-5xl">
            Connect. Care. Create Change.
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-slate-300 max-w-2xl mb-10 leading-relaxed animate-in slide-in-from-bottom-6 duration-700 delay-200 fill-mode-both">
          Share environmental issues, discover sustainable ideas and turn small actions into meaningful impact. <br/>
          <span className="italic text-eco-200 mt-2 block">"निसर्गासाठी एकत्र येऊया" - Let's come together for nature.</span>
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-in slide-in-from-bottom-8 duration-700 delay-300 fill-mode-both">
          <Button 
            onClick={onShareClick}
            className="h-12 px-8 bg-gradient-to-r from-eco-500 to-eco-600 hover:from-eco-600 hover:to-eco-700 text-white font-medium shadow-lg shadow-eco-500/25 border-none"
          >
            Share an Environmental Issue
          </Button>
          <Button 
            variant="outline"
            onClick={() => navigate('/challenges')}
            className="h-12 px-8 bg-white/10 backdrop-blur-md border-white/20 text-white hover:bg-white/20 hover:text-white group"
          >
            Take an Eco Challenge
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </div>
      
      {/* Decorative floating elements */}
      <Leaf className="absolute top-12 left-10 w-8 h-8 text-eco-500/30 -rotate-45 animate-float hidden md:block pointer-events-none" />
      <Leaf className="absolute bottom-16 right-16 w-12 h-12 text-earth-500/30 rotate-45 animate-float-delayed hidden md:block pointer-events-none" />
    </div>
  );
};
