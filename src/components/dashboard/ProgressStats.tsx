import type { ReactNode } from 'react';
import { BookOpen, Target, Clock } from 'lucide-react';

interface ProgressStatsProps {
  currentCourse: string;
  progress: number;
}

const ProgressStats = ({ currentCourse, progress }: ProgressStatsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <StatCard
        icon={<BookOpen className="w-8 h-8 text-blue-500" />}
        label="Current Course"
        value={currentCourse}
        subtext="In Progress"
      />
      <StatCard
        icon={<Target className="w-8 h-8 text-red-500" />}
        label="Course Progress"
        value={`${progress}%`}
        subtext="Keep up the great work!"
      />
      <StatCard
        icon={<Clock className="w-8 h-8 text-green-500" />}
        label="Learning Time"
        value="24h 30m"
        subtext="This month"
      />
    </div>
  );
};

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  subtext: string;
}

const StatCard = ({ icon, label, value, subtext }: StatCardProps) => {
  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <div className="flex items-start justify-between mb-4">
        {icon}
        <span className="text-xs font-medium text-gray-500 uppercase">{label}</span>
      </div>
      <div className="space-y-1">
        <h4 className="text-2xl font-bold">{value}</h4>
        <p className="text-sm text-gray-500">{subtext}</p>
      </div>
    </div>
  );
};

export default ProgressStats;