// NOTE: Not shown on the admin dashboard for now, kept for future use.
// To re-enable it, uncomment its import and section in pages/AdminPage.tsx.
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, Users, DollarSign, TrendingUp, RefreshCw } from 'lucide-react';
import aiSifuService, { AISifuAnalytics } from '../../services/aiSifuService';

const AiSifuAnalyticsComponent = () => {
  const [analytics, setAnalytics] = useState<AISifuAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [popularQuestionsPage, setPopularQuestionsPage] = useState(0);
  const questionsPerPage = 5;

  // Color calculation functions for cache performance indicators
  const getCachedResponsesColor = (count: number): string => {
    // For 2000 users with avg 5-10 questions each = 10K-20K total questions
    // Unique questions might be 20-30% of total = 2K-6K unique questions
    // With some variation, 10K cached responses is a reasonable upper bound for "good"
    if (count < 10000) return 'text-green-600';
    if (count < 25000) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCacheHitsColor = (hits: number): string => {
    // For 2000 users asking 5-10 questions monthly = 10K-20K questions/month
    // With 30-50% cache hit rate = 3K-10K cache hits/month is normal
    // 50K hits indicates very heavy usage or high cache efficiency
    if (hits < 50000) return 'text-green-600';
    if (hits < 150000) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Pagination helpers
  const getPaginatedQuestions = () => {
    const questions = popular_questions || [];
    const start = popularQuestionsPage * questionsPerPage;
    return questions.slice(start, start + questionsPerPage);
  };

  const getTotalQuestionsPages = () => {
    const questions = popular_questions || [];
    return Math.ceil(questions.length / questionsPerPage);
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await aiSifuService.getAnalytics();
      setAnalytics(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch AI Sifu analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const cleanCache = async () => {
    try {
      await aiSifuService.cleanCache();
      // Refresh analytics after cleaning cache
      fetchAnalytics();
    } catch (err: any) {
      console.error('Failed to clean cache:', err);
      setError('Failed to clean cache');
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6">
          <span className="block sm:inline">{error || 'Failed to load analytics'}</span>
        </div>
        <button
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const { overview: rawOverview, popular_questions, cache_stats, daily_costs } = analytics;
  // The page reads two fields the AISifuAnalytics type does not declare.
  const overview = rawOverview as typeof rawOverview & {
    active_users?: number;
    cached_responses: number;
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Bot className="w-8 h-8 text-secondary-500" />
          <h1 className="text-2xl font-bold text-gray-900">AI Sifu Analytics</h1>
        </div>
          <div className="flex gap-2">
            <button
              onClick={cleanCache}
              className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors flex items-center gap-2"
              title="Remove expired cache entries to free up database storage and improve performance"
            >
              <RefreshCw className="w-4 h-4" />
              Clean Cache
            </button>
            <button
              onClick={fetchAnalytics}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
              title="Refresh analytics data to see the latest AI Sifu usage statistics"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Questions</p>
                <p className="text-2xl font-bold text-gray-900">{overview.total_questions?.toLocaleString() || 0}</p>
              </div>
              <Bot className="w-8 h-8 text-blue-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Users</p>
                <p className="text-2xl font-bold text-gray-900">{overview.active_users?.toLocaleString() || 0}</p>
              </div>
              <Users className="w-8 h-8 text-green-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cache Hit Rate</p>
                <p className="text-2xl font-bold text-gray-900">
                  {overview.total_questions ? 
                    ((overview.cached_responses / overview.total_questions) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Cost</p>
                <p className="text-2xl font-bold text-gray-900">${((overview.total_cost_cents || 0) / 100).toFixed(2)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-red-500" />
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Popular Questions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow"
          >
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Popular Questions</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {getPaginatedQuestions().map((question, index) => (
                  <div key={index} className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 truncate">{question.question_text}</p>
                      <p className="text-xs text-gray-500">
                        {question.usage_count} uses • {question.avg_response_time}ms avg
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 ml-2">
                      ${((question.total_cost_cents || 0) / 100).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              
              {/* Pagination */}
              {getTotalQuestionsPages() > 1 && (
                <div className="px-6 pb-4 flex justify-center gap-2">
                  <button
                    onClick={() => setPopularQuestionsPage(Math.max(0, popularQuestionsPage - 1))}
                    disabled={popularQuestionsPage === 0}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-sm text-gray-600">
                    {popularQuestionsPage + 1} of {getTotalQuestionsPages()}
                  </span>
                  <button
                    onClick={() => setPopularQuestionsPage(Math.min(getTotalQuestionsPages() - 1, popularQuestionsPage + 1))}
                    disabled={popularQuestionsPage >= getTotalQuestionsPages() - 1}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Daily Costs Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-lg shadow"
          >
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Daily Usage (Last 30 Days)</h2>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {(daily_costs || []).slice(0, 10).map((day, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">
                      {new Date(day.date).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-900">
                        {day.questions_count} questions
                      </span>
                      <span className="text-sm font-medium text-gray-900">
                        ${((day.daily_cost_cents || 0) / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Cache Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 bg-white rounded-lg shadow"
        >
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Cache Performance</h2>
          </div>
          <div className="p-6">
            {/* Main metrics in a single row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="text-center">
                <p className={`text-2xl font-bold ${getCachedResponsesColor(cache_stats?.total_cached || 0)}`}>
                  {cache_stats?.total_cached || 0}
                </p>
                <p className="text-sm text-gray-600">Cached Responses</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold ${getCacheHitsColor(cache_stats?.total_cache_hits || 0)}`}>
                  {cache_stats?.total_cache_hits || 0}
                </p>
                <p className="text-sm text-gray-600">Cache Hits</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">
                  {cache_stats?.avg_usage_per_question && typeof cache_stats.avg_usage_per_question === 'number' 
                    ? cache_stats.avg_usage_per_question.toFixed(1) 
                    : '0.0'}
                </p>
                <p className="text-sm text-gray-600">Avg Uses per Question</p>
              </div>
            </div>
            
            {/* Performance Indicators */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Performance Indicators</h3>
              
              {/* Cached Responses and Cache Hits in same row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <h4 className="text-xs font-medium text-gray-600 mb-2">Cached Responses</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-green-600"></div>
                      <span className="text-gray-600">Good (&lt; 10K entries)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-yellow-600"></div>
                      <span className="text-gray-600">Monitor (10K - 25K)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-red-600"></div>
                      <span className="text-gray-600">Clean (&gt; 25K entries)</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-xs font-medium text-gray-600 mb-2">Cache Hits</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-green-600"></div>
                      <span className="text-gray-600">Efficient (&lt; 50K hits)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-yellow-600"></div>
                      <span className="text-gray-600">Heavy (50K - 150K)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-red-600"></div>
                      <span className="text-gray-600">Overloaded (&gt; 150K)</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Red indicators description in separate row */}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs text-gray-500 leading-relaxed">
                  <strong>Red indicators:</strong> Consider cleaning cache to improve database performance and response times.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
    </div>
  );
};

export default AiSifuAnalyticsComponent;