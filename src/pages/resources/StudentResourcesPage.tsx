import React, { useState, useEffect } from 'react';
import FocusImage, { CoverFocus } from '../../components/common/FocusImage';
import { FileText, Video, Music, ChevronLeft, ChevronRight, Lock, ShoppingCart, BookOpen, X, Download, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import resourceService, { Resource } from '../../services/resourceService';
import courseService from '../../services/courseService';
import stripeService from '../../services/stripeService';
import paypalService from '../../services/paypalService';
import { Course } from '../../types';
import AudioPlayer from '../../components/resources/AudioPlayer';
import MembersArticles from '../../components/resources/MembersArticles';
import { recordOpened } from '../../components/membership/ContinueLearning';
import { Link } from 'react-router-dom';
import EbookReader from '../../components/resources/EbookReader';
import { trackEvent } from '../../utils/analytics';
import { safeHtml } from '../../utils/safeHtml';
import { escapeHtml } from '../../utils/richText';
import PassResourcesNote from '../../components/membership/PassResourcesNote';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const StudentResourcesPage = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [resourcesPerPage] = useState(4);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  // Paid ebook read online with the Series Pass
  const [reading, setReading] = useState<Resource | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [purchasingResource, setPurchasingResource] = useState<{resourceId: number, method: string} | null>(null);
  const [expandedDescription, setExpandedDescription] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch both resources and courses simultaneously
        const [resourcesData, coursesData] = await Promise.all([
          resourceService.getResources(),
          courseService.getAllCourses()
        ]);
        setResources(resourcesData);
        setCourses(coursesData);
        
        // ?open=<id>: open that resource (from the Series Pass card)
        const openId = new URLSearchParams(window.location.search).get('open');
        const toOpen = openId && resourcesData.find((r: Resource) => r.id.toString() === openId);
        if (toOpen && toOpen.is_add_on && !toOpen.user_has_access && toOpen.pass_access) {
          setReading(toOpen);
        } else if (toOpen && (!toOpen.is_add_on || toOpen.user_has_access)) {
          setSelectedResource(toOpen);
          setShowModal(true);
          if (toOpen.type === 'manual') recordOpened('ebook', toOpen.id);
        }

        // Check if we need to auto-open a resource after purchase (both Stripe and PayPal flows)
        const autoOpenResourceId = localStorage.getItem('autoOpenResourceId');
        if (autoOpenResourceId) {
          const resourceToOpen = resourcesData.find((r: Resource) => r.id.toString() === autoOpenResourceId);
          if (resourceToOpen && resourceToOpen.user_has_access) {
            // Resource was successfully purchased, open modal directly
            setSelectedResource(resourceToOpen);
            setShowModal(true);
            localStorage.removeItem('autoOpenResourceId'); // Clean up
          } else {
            // Resource not found or still not accessible, clean up
            localStorage.removeItem('autoOpenResourceId');
          }
        }
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load resources. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getCourseTitles = (courseIds: number[] | undefined) => {
    if (!courseIds || courseIds.length === 0) return 'No related courses';
    
    // Look up actual course names from the courses data
    const courseNames = courseIds.map(id => {
      const course = courses.find(c => parseInt(c.id) === id);
      return course ? course.title : `Course ${id}`;
    });
    
    return courseNames.join(', ');
  };

  // Pagination calculations
  const indexOfLastResource = currentPage * resourcesPerPage;
  const indexOfFirstResource = indexOfLastResource - resourcesPerPage;
  const currentResources = resources.slice(indexOfFirstResource, indexOfLastResource);
  const totalPages = Math.ceil(resources.length / resourcesPerPage);

  // Pagination handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageClick = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const openResourceModal = (resource: Resource) => {
    // Series Pass: paid ebooks open in the protected reader
    if (resource.is_add_on && !resource.user_has_access && resource.pass_access) {
      setReading(resource);
      return;
    }
    // Only open modal if user has access to the resource
    if (!resource.is_add_on || resource.user_has_access) {
      // Track resource view
      trackEvent('resource_view', {
        resource_id: resource.id,
        resource_title: resource.title,
        resource_type: resource.type
      });

      setSelectedResource(resource);
      setShowModal(true);
      // Remember the ebook (the Series Pass card's "pick up where you left off")
      if (resource.type === 'manual') recordOpened('ebook', resource.id);
    }
  };

  const handleCardClick = (resource: Resource) => {
    // Open resource modal directly (like in shop)
    openResourceModal(resource);
  };

  const closeResourceModal = () => {
    setSelectedResource(null);
    setShowModal(false);
  };

  const truncateText = (text: string, maxLength: number = 120) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trimEnd() + '...';
  };

  const downloadAsPDF = async (resource: Resource) => {
    // Track resource download
    trackEvent('resource_download', {
      resource_id: resource.id,
      resource_title: resource.title,
      resource_type: resource.type,
      download_format: 'pdf'
    });

    try {
      // Create a new window for PDF generation
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to download PDF');
        return;
      }

      // Create HTML content for PDF
      const content = resource.type === 'manual' ? resource.content : resource.content?.replace(/\n/g, '<br>');
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${resource.title}</title>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
            }
            h1 {
              color: #1a202c;
              border-bottom: 2px solid #e2e8f0;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }
            h2, h3, h4, h5, h6 {
              color: #2d3748;
              margin-top: 24px;
              margin-bottom: 12px;
            }
            p {
              margin-bottom: 12px;
            }
            .meta {
              color: #718096;
              font-size: 14px;
              margin-bottom: 20px;
              padding: 10px;
              background-color: #f7fafc;
              border-left: 4px solid #e2e8f0;
            }
            .content {
              margin-top: 20px;
            }
            img {
              max-width: 100%;
              height: auto;
              margin: 10px 0;
            }
            blockquote {
              border-left: 4px solid #e2e8f0;
              padding-left: 16px;
              margin: 16px 0;
              color: #4a5568;
            }
            @media print {
              body {
                margin: 0;
                padding: 15mm;
              }
            }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(resource.title || '')}</h1>
          <div class="meta">
            <strong>Author:</strong> ${escapeHtml(resource.author || '')}<br>
            <strong>Type:</strong> ${resource.type === 'manual' ? 'Manual (eBook)' : 'Article'}<br>
            <strong>Created:</strong> ${new Date(resource.created_at).toLocaleDateString()}
            ${resource.description ? `<br><strong>Description:</strong> ${escapeHtml(resource.description)}` : ''}
          </div>
          <div class="content">
            ${safeHtml(content) || 'No content available'}
          </div>
        </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // Wait for content to load then trigger print
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  const handlePurchaseAddOn = async (resource: Resource, paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
    if (!resource.price) return;
    
    // Get the first related course ID for the add-on purchase
    const courseId = resource.related_courses && resource.related_courses.length > 0 
      ? resource.related_courses[0] 
      : null;
    
    if (!courseId) {
      setError('This resource is not linked to a course. Please contact support.');
      return;
    }
    
    try {
      setPurchasingResource({resourceId: resource.id, method: paymentMethod});
      // Store the resource to auto-open after purchase
      localStorage.setItem('autoOpenResourceId', resource.id.toString());
      
      if (paymentMethod === 'paypal') {
        await paypalService.purchaseAddOn(resource.id, resource.price, courseId);
      } else {
        await stripeService.purchaseAddOn(resource.id, resource.price, courseId);
      }
    } catch (error) {
      console.error('Failed to purchase add-on:', error);
      setError('Failed to initiate purchase. Please try again.');
      setPurchasingResource(null);
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  // Full content renderer for modal
  const renderFullResourceContent = (resource: Resource) => {
    // Check if resource is an add-on and user doesn't have access
    if (resource.is_add_on && !resource.user_has_access) {
      return (
        <div className="flex flex-col items-center justify-center py-16 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <Lock className="w-16 h-16 text-gray-400 mb-6" />
          <h3 className="text-xl font-semibold text-gray-700 mb-3">Premium Content</h3>
          <p className="text-gray-500 text-center mb-8 max-w-md">
            This is a premium add-on that requires purchase to access. Get instant access to this exclusive content.
          </p>
          <div className="flex flex-col items-center gap-4">
            <span className="text-3xl font-bold text-secondary-600">${resource.price}</span>
            <div className="flex gap-3">
              <button
                onClick={() => handlePurchaseAddOn(resource, 'stripe')}
                disabled={purchasingResource?.resourceId === resource.id}
                className="flex items-center gap-2 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-secondary-400 focus:ring-opacity-50"
              >
                {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'stripe' ? (
                  <>Purchasing...</>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    Pay with Card
                  </>
                )}
              </button>
              <button
                onClick={() => handlePurchaseAddOn(resource, 'paypal')}
                disabled={purchasingResource?.resourceId === resource.id}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-50"
              >
                {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'paypal' ? (
                  <>Purchasing...</>
                ) : (
                  <>
                    <div className="w-4 h-4 bg-white rounded flex items-center justify-center">
                      <span className="text-blue-600 font-bold text-xs">PP</span>
                    </div>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Render full content for free resources or purchased add-ons
    switch (resource.type) {
      case 'blog':
        return (
          <div className="prose max-w-none">
            <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">{resource.content || ''}</p>
          </div>
        );
      case 'manual':
        return (
          <div className="prose prose-sm max-w-none">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-amber-600 text-lg">📖</span>
                <span className="text-sm font-medium text-amber-800">Interactive Manual</span>
              </div>
              <p className="text-xs text-amber-700">
                This comprehensive manual includes formatted content, images, and interactive elements.
              </p>
            </div>
            
            <div 
              className="manual-content prose prose-lg max-w-none prose-headings:text-gray-800 prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:text-gray-600 prose-p:leading-relaxed prose-a:text-secondary-600 prose-a:underline hover:prose-a:text-secondary-700 prose-strong:text-gray-800 prose-em:text-gray-700 prose-ul:text-gray-600 prose-ol:text-gray-600 prose-li:mb-1 prose-img:rounded-lg prose-img:shadow-md prose-blockquote:border-l-4 prose-blockquote:border-secondary-500 prose-blockquote:bg-gray-50 prose-blockquote:pl-4 prose-blockquote:py-2"
              style={{
                lineHeight: '1.7',
              }}
              dangerouslySetInnerHTML={{ __html: safeHtml(resource.content) }}
            />
          </div>
        );
      case 'video':
        return (
          <div>
            <div className="aspect-video bg-gray-100 rounded-lg mb-6 overflow-hidden">
              <video
                src={resource.video_url}
                controls
                className="w-full h-full rounded-lg"
                poster={resource.thumbnail}
              />
            </div>
            {resource.description && (
              <p className="text-gray-600 leading-relaxed">{resource.description}</p>
            )}
          </div>
        );
      case 'audio':
        return (
          <div className="mt-4">
            <AudioPlayer
              src={resource.audio_url || ''}
              title={resource.title}
              duration={resource.duration || ''}
            />
            {resource.description && (
              <p className="text-gray-600 leading-relaxed mt-4">{resource.description}</p>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  // Card preview content (truncated)
  const renderCardPreview = (resource: Resource) => {
    if (resource.is_add_on && !resource.user_has_access) {
      return (
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Lock className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-medium text-amber-800">Premium Content</span>
          </div>
          <p className="text-sm text-gray-600 mb-4 leading-relaxed">
            {resource.description || 'This premium resource contains exclusive content that requires purchase to access.'}
          </p>
          <div className="flex justify-center">
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePurchaseAddOn(resource, 'stripe');
                }}
                disabled={purchasingResource?.resourceId === resource.id}
                className="flex items-center gap-1 px-3 py-1.5 bg-secondary-500 text-white text-xs rounded-md hover:bg-secondary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-secondary-400 focus:ring-opacity-50"
              >
                {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'stripe' ? (
                  <>Purchasing...</>
                ) : (
                  <>
                    <CreditCard className="w-3 h-3" />
                    ${resource.price}
                  </>
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePurchaseAddOn(resource, 'paypal');
                }}
                disabled={purchasingResource?.resourceId === resource.id}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-50"
              >
                {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'paypal' ? (
                  <>Purchasing...</>
                ) : (
                  <>
                    <div className="w-3 h-3 bg-white rounded flex items-center justify-center">
                      <span className="text-blue-600 font-bold text-xs">PP</span>
                    </div>
                    ${resource.price}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    switch (resource.type) {
      case 'blog':
        return (
          <p className="text-gray-600 text-sm leading-relaxed">
            {truncateText(resource.content || 'No content available', 100)}
          </p>
        );
      case 'manual':
        return (
          <div>
            <div className="bg-amber-50 border border-amber-200 rounded p-2 mb-2">
              <span className="text-xs text-amber-700 font-medium">📖 Manual</span>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed">
              {truncateText(resource.content?.replace(/<[^>]*>/g, '') || 'No content available', 80)}
            </p>
          </div>
        );
      case 'video':
        return (
          <div>
            <div className="aspect-video bg-gray-100 rounded mb-2 overflow-hidden relative">
              <FocusImage
                src={resource.thumbnail || logo}
                alt={resource.title}
                className="w-full h-full object-cover"
                focus={resource.thumbnail_focus}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20">
                <Video className="w-8 h-8 text-white" />
              </div>
            </div>
            {resource.description && (
              <p className="text-gray-600 text-sm">{truncateText(resource.description, 80)}</p>
            )}
          </div>
        );
      case 'audio':
        return (
          <div>
            <div className="flex items-center gap-2 p-3 bg-purple-50 rounded-lg mb-2">
              <Music className="w-5 h-5 text-purple-500" />
              <span className="text-sm font-medium text-purple-700">Audio Content</span>
              {resource.duration && (
                <span className="text-xs text-purple-600 ml-auto">{resource.duration}</span>
              )}
            </div>
            {resource.description && (
              <p className="text-gray-600 text-sm">{truncateText(resource.description, 80)}</p>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'blog':
        return <div className="p-2 bg-blue-100 rounded-lg"><FileText className="w-4 h-4 text-blue-600" /></div>;
      case 'manual':
        return <div className="p-2 bg-amber-100 rounded-lg"><BookOpen className="w-4 h-4 text-amber-600" /></div>;
      case 'video':
        return <div className="p-2 bg-red-100 rounded-lg"><Video className="w-4 h-4 text-red-600" /></div>;
      case 'audio':
        return <div className="p-2 bg-purple-100 rounded-lg"><Music className="w-4 h-4 text-purple-600" /></div>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">{error}</div>
            <button 
              onClick={() => window.location.reload()} 
              className="px-4 py-2 btn-primary rounded-lg"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <motion.h1 
          className="text-2xl font-bold mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Learning Resources
        </motion.h1>

        {/* What the Series Pass opens here, beside buying on its own */}
        <PassResourcesNote />

        {resources.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-64 text-center'>
            <div className='text-gray-400 mb-4'>
              <svg className='w-16 h-16 mx-auto' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1} d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' />
              </svg>
            </div>
            <h3 className='text-lg font-medium text-gray-900 mb-2'>No learning resources available</h3>
            <p className='text-gray-500 max-w-md'>No learning resources have been published yet. Check back soon for new educational content!</p>
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start"
            variants={container}
            initial="hidden"
            animate="show"
          >
            <AnimatePresence>
              {currentResources.map((resource, index) => (
                <CoverFocus<HTMLDivElement>
                  key={resource.id}
                  src={resource.thumbnail || logo}
                  focus={resource.thumbnail_focus}
                >
                {(focusRef, focusPosition) => (
                <motion.div
                  ref={focusRef}
                  variants={item}
                  className="rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden cursor-pointer flex flex-col relative"
                  style={{
                    height: expandedDescription === resource.id ? '500px' : '400px',
                    backgroundImage: `url(${resource.thumbnail || logo})`,
                    backgroundSize: 'cover',
                    backgroundPosition: focusPosition || 'center',
                    backgroundRepeat: 'no-repeat',
                    transition: 'height 0.3s ease-in-out'
                  }}
                  whileHover={{ 
                    scale: 1.02,
                    transition: { duration: 0.2 }
                  }}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, y: -20 }}
                  onClick={() => handleCardClick(resource)}
                >
                  {/* Dark overlay for text readability */}
                  <div className="absolute inset-0 bg-black/60 rounded-xl"></div>

                  <div className="p-6 h-full flex flex-col relative z-10">
                    {/* Resource Type Badge and Status Pills */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/20 text-white backdrop-blur-sm">
                        {getResourceIcon(resource.type)}
                        <span className="ml-2 capitalize">
                          {resource.type === 'blog' ? 'Article' : 
                           resource.type === 'manual' ? 'Manual (eBook)' : 
                           resource.type}
                        </span>
                      </span>
                      {resource.is_add_on && (
                        <div>
                          {resource.user_has_access ? (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              ✓ Purchased
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              💎 ${resource.price}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-xl font-bold text-white mb-2 line-clamp-2">
                      {resource.title}
                    </h3>

                    {/* Author */}
                    <p className="text-sm text-white/80 mb-3">
                      by {resource.author}
                    </p>

                    {/* Description Area */}
                    <div className={expandedDescription === resource.id ? "mb-4" : "flex-grow mb-4"}>
                      {resource.description ? (
                        <div>
                          {expandedDescription === resource.id ? (
                            <div className="space-y-2">
                              <div className="max-h-32 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/30 scrollbar-track-transparent">
                                <p className="text-white/90 text-sm leading-relaxed">
                                  {resource.description}
                                </p>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedDescription(null);
                                }}
                                className="text-white/80 text-sm hover:text-white transition-colors underline"
                              >
                                Hide Description
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedDescription(resource.id);
                                }}
                                className="text-white/80 text-sm font-medium hover:text-white transition-colors underline"
                              >
                                Read Description
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-white/60 text-sm">No description available</p>
                        </div>
                      )}
                    </div>

                    {/* Course Relationship */}
                    {resource.related_courses && resource.related_courses.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-white/70 font-medium line-clamp-1">
                          Resource is beneficial to {getCourseTitles(resource.related_courses)}
                        </p>
                      </div>
                    )}

                    {/* Footer - Price or Access Button - Always at bottom */}
                    <div className="pt-4 border-t border-white/20 mt-auto">
                      {resource.is_add_on && !resource.user_has_access && resource.pass_access === 'full' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setReading(resource);
                          }}
                          className="w-full flex items-center justify-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium"
                        >
                          <BookOpen className="w-4 h-4 mr-2" />
                          Read with your Pass
                        </button>
                      ) : resource.is_add_on && !resource.user_has_access ? (
                        <>
                          {resource.type === 'manual' && resource.pass_access === 'preview' && (resource.free_chapters ?? 2) > 0 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setReading(resource);
                              }}
                              className="w-full mb-3 flex items-center justify-center px-4 py-2 bg-white/90 text-primary-800 rounded-lg hover:bg-white transition-colors font-medium text-sm"
                            >
                              <BookOpen className="w-4 h-4 mr-2" />
                              Read the first {resource.free_chapters ?? 2} chapter{(resource.free_chapters ?? 2) === 1 ? '' : 's'}
                            </button>
                          )}
                          <div className="flex items-center justify-center mb-4">
                            <span className="text-2xl font-bold text-white">
                              ${resource.price}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePurchaseAddOn(resource, 'stripe');
                              }}
                              disabled={purchasingResource?.resourceId === resource.id}
                              className="flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'stripe' ? (
                                <>Purchasing...</>
                              ) : (
                                <>
                                  <CreditCard className="w-4 h-4 mr-1" />
                                  Credit Card
                                </>
                              )}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePurchaseAddOn(resource, 'paypal');
                              }}
                              disabled={purchasingResource?.resourceId === resource.id}
                              className="flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'paypal' ? (
                                <>Purchasing...</>
                              ) : (
                                <>
                                  <div className="w-4 h-4 bg-white rounded mr-1 flex items-center justify-center">
                                    <span className="text-blue-600 font-bold text-xs">PP</span>
                                  </div>
                                  PayPal
                                </>
                              )}
                            </button>
                          </div>
                          {resource.type === 'manual' && !resource.pass_access && (resource.free_chapters ?? 2) > 0 && (
                            <Link
                              to="/app"
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2 block text-center text-xs text-white/85 underline hover:text-white"
                            >
                              Read the first chapters free with the Monthly Pass
                            </Link>
                          )}
                        </>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openResourceModal(resource);
                          }}
                          className="w-full flex items-center justify-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium"
                        >
                          <div className="w-4 h-4 mr-2">
                            {resource.type === 'video' ? <Video className="w-4 h-4" /> :
                             resource.type === 'audio' ? <Music className="w-4 h-4" /> :
                             <FileText className="w-4 h-4" />}
                          </div>
                          View Content
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
                )}
                </CoverFocus>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <motion.div 
            className="flex flex-wrap items-center justify-between gap-3 mt-8 px-3 sm:px-4 py-3 bg-white border border-gray-200 rounded-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center text-sm text-gray-500">
              <span>
                Showing {indexOfFirstResource + 1} to {Math.min(indexOfLastResource, resources.length)} of {resources.length} resources
              </span>
            </div>
            
            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
              {/* Previous Button */}
              <motion.button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
                  currentPage === 1
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                whileHover={currentPage === 1 ? {} : { scale: 1.05 }}
                whileTap={currentPage === 1 ? {} : { scale: 0.95 }}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </motion.button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
                  <motion.button
                    key={pageNumber}
                    onClick={() => handlePageClick(pageNumber)}
                    className={`w-10 h-10 rounded-lg transition-colors ${
                      pageNumber === currentPage
                        ? 'bg-secondary-500 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    {pageNumber}
                  </motion.button>
                ))}
              </div>

              {/* Next Button */}
              <motion.button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
                  currentPage === totalPages
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                whileHover={currentPage === totalPages ? {} : { scale: 1.05 }}
                whileTap={currentPage === totalPages ? {} : { scale: 0.95 }}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Articles for members (and Series Pass holders) */}
        <MembersArticles />

        {/* Resource Modal */}
        <AnimatePresence>
          {reading && (
            <EbookReader
              id={reading.id}
              onClose={() => setReading(null)}
              onBuy={reading.pass_access === 'preview' ? (method) => handlePurchaseAddOn(reading, method) : undefined}
            />
          )}

          {showModal && selectedResource && (
            <motion.div
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeResourceModal}
            >
              <motion.div
                className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-hidden w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    {getResourceIcon(selectedResource.type)}
                    <div>
                      <h2 className="text-2xl font-bold">{selectedResource.title}</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-gray-500">By {selectedResource.author}</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-500">
                          {new Date(selectedResource.created_at).toLocaleDateString()}
                        </span>
                        {selectedResource.is_add_on && (
                          <>
                            <span className="text-sm text-gray-400">•</span>
                            {selectedResource.user_has_access ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                ✓ Purchased
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                💎 Premium - ${selectedResource.price}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* PDF Download Button - only show for articles and manuals */}
                    {(selectedResource.type === 'blog' || selectedResource.type === 'manual') && 
                     (!selectedResource.is_add_on || selectedResource.user_has_access) && (
                      <button
                        onClick={() => downloadAsPDF(selectedResource)}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        title="Download as PDF"
                      >
                        <Download className="w-5 h-5 text-gray-600" />
                      </button>
                    )}
                    <button
                      onClick={closeResourceModal}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                {/* Modal Body */}
                <div className="p-6 overflow-y-auto max-h-[70vh]">
                  {selectedResource.description && (
                    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-semibold text-gray-800 mb-2">Description</h3>
                      <p className="text-gray-600 leading-relaxed">{selectedResource.description}</p>
                    </div>
                  )}

                  <div className="mb-6">
                    {renderFullResourceContent(selectedResource)}
                  </div>

                  {selectedResource.related_courses && selectedResource.related_courses.length > 0 && (
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="font-semibold text-gray-800 mb-2">Related Courses</h3>
                      <p className="text-sm text-gray-600">{getCourseTitles(selectedResource.related_courses)}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default StudentResourcesPage;