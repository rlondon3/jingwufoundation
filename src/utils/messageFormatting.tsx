/**
 * Message formatting utilities for handling structured text in messaging system
 */
import React from 'react';

// Check if message needs formatting (support messages or structured content)
export const needsFormatting = (text: string): boolean => {
  return text.includes('**Support Request**') || 
         text.includes('**Category:**') ||
         text.includes('=====') ||
         text.includes('━━━━━') ||
         text.includes('\n•') ||
         text.includes('\n1.') ||
         text.includes('\n2.') ||
         text.length > 200; // Long messages likely have structure
};

// Format message text to handle markdown-style formatting and preserve line breaks
export const formatMessageText = (text: string): string => {
  // Convert **bold** to <strong> tags
  let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Convert === sections === to bold headers
  formatted = formatted.replace(/=====(.*?)=====/g, '<strong class="text-gray-800 block mb-2 mt-4">$1</strong>');
  
  // Convert ━━━ separators to horizontal lines
  formatted = formatted.replace(/━{10,}/g, '<hr class="border-gray-300 my-3">');
  
  // Convert bullet points
  formatted = formatted.replace(/\n•\s/g, '\n• ');
  
  // Convert numbered lists (preserve the structure)
  formatted = formatted.replace(/\n(\d+)\.\s/g, '\n<strong>$1.</strong> ');
  
  return formatted;
};

// Props interface for the FormattedMessage component
export interface FormattedMessageProps {
  text: string;
  className?: string;
}

// React component for rendering formatted messages
export const FormattedMessage: React.FC<FormattedMessageProps> = ({ text, className = '' }) => {
  if (needsFormatting(text)) {
    return (
      <div 
        className={`whitespace-pre-wrap ${className}`}
        dangerouslySetInnerHTML={{ __html: formatMessageText(text) }}
      />
    );
  }
  
  return <p className={`whitespace-pre-wrap ${className}`}>{text}</p>;
};