import { CheckCircle, Trophy, Droplets, Ban, TreePine, Bus, Leaf as LeafIcon } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useAppContext } from '../../context/AppContext';
import { cn } from '../../utils/cn';

const ICONS = {
  Droplets, Ban, TreePine, Bus, Leaf: LeafIcon
};

export const ChallengeCard = ({ challenge }) => {
  const { completeChallenge } = useAppContext();
  const Icon = ICONS[challenge.icon] || Trophy;

  return (
    <Card className={cn("relative overflow-hidden transition-all duration-300", challenge.isCompleted ? "border-eco-500 bg-eco-50 dark:bg-eco-900/20" : "")}>
      {challenge.isCompleted && (
        <div className="absolute -right-6 -top-6 w-24 h-24 bg-eco-500 rounded-full opacity-10"></div>
      )}
      
      <div className="flex items-start gap-4">
        <div className={cn(
          "p-3 rounded-2xl shrink-0 transition-colors",
          challenge.isCompleted ? "bg-eco-500 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        )}>
          <Icon className="w-6 h-6" />
        </div>
        
        <div className="flex-1">
          <div className="flex justify-between items-start mb-1">
            <h3 className="font-bold text-slate-900 dark:text-white leading-tight pr-2">
              {challenge.title}
            </h3>
            <span className="text-sm font-bold text-eco-600 dark:text-eco-400 whitespace-nowrap">
              +{challenge.ecoPoints} pt
            </span>
          </div>
          
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge variant="secondary">{challenge.difficulty}</Badge>
            <Badge variant="earth">{challenge.duration}</Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex-1 mr-4">
              <div className="flex justify-between text-xs mb-1 text-slate-500">
                <span>Progress</span>
                <span>{challenge.isCompleted ? challenge.target : challenge.progress} / {challenge.target}</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                <div 
                  className="bg-eco-500 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: challenge.isCompleted ? '100%' : `${(challenge.progress / challenge.target) * 100}%` }}
                ></div>
              </div>
            </div>
            
            <Button
              size="sm"
              variant={challenge.isCompleted ? "ghost" : "primary"}
              className={challenge.isCompleted ? "text-eco-600" : ""}
              onClick={() => completeChallenge(challenge.id)}
              disabled={challenge.isCompleted}
            >
              {challenge.isCompleted ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-1.5" />
                  Done
                </>
              ) : (
                'Complete'
              )}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};
