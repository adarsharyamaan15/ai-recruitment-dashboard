import { useState, useEffect, useCallback } from 'react';

interface AISuggestion {
  text: string;
  loading: boolean;
  error: string | null;
}

// Fallback suggestions for when API fails
const FALLBACK_SUGGESTIONS: Record<string, string[]> = {
  bio: [
    "I am a passionate and results-driven professional with expertise in strategic consulting and business optimization. My unique approach combines analytical thinking with creative problem-solving, helping clients achieve their goals through innovative solutions and proven methodologies.",
    "As a dedicated consultant, I bring a fresh perspective and deep expertise to every project. My background in business strategy and process improvement enables me to deliver exceptional value to clients while maintaining the highest standards of professionalism and quality.",
    "I am a skilled professional consultant committed to helping businesses thrive in today's competitive landscape. My expertise spans strategic planning, operational efficiency, and delivering sustainable results that drive long-term success for my clients."
  ],
  positioningStatement: [
    "I am a strategic consultant who transforms business challenges into growth opportunities through data-driven insights and proven methodologies, delivering measurable results that exceed client expectations.",
    "As a results-oriented consultant, I specialize in helping organizations optimize their operations and achieve sustainable growth through innovative strategies and hands-on implementation support.",
    "I am a trusted advisor who combines deep industry expertise with practical problem-solving skills to help businesses navigate complex challenges and achieve their strategic objectives."
  ],
  experience: [
    "Led strategic initiatives that resulted in 25% revenue growth and improved operational efficiency by 30%. Managed cross-functional teams and delivered projects on time and under budget while exceeding client expectations.",
    "Successfully implemented new systems and processes that reduced costs by 20% and improved customer satisfaction scores by 35%. Collaborated with senior leadership to develop and execute strategic plans.",
    "Delivered high-impact solutions that generated $2M in additional revenue and streamlined operations. Built strong client relationships and consistently exceeded project objectives while maintaining high quality standards."
  ],
  expertise: [
    "Strategic consulting with expertise in business transformation, digital innovation, and operational excellence. Specialized in helping organizations navigate complex challenges and achieve sustainable growth.",
    "Professional services focused on delivering measurable results through data-driven insights and proven methodologies. Expert in process optimization, change management, and strategic planning.",
    "Consulting professional with deep expertise in business strategy, technology implementation, and organizational development. Committed to delivering exceptional value and building long-term client partnerships."
  ],
  pricing: [
    "Strategic consulting services starting at $150/hour, with project-based pricing available for comprehensive engagements. Value-focused pricing that reflects the quality and results delivered to clients.",
    "Professional consulting rates from $125/hour, with custom pricing for long-term partnerships and complex projects. Investment-based pricing that ensures clients receive maximum ROI.",
    "Expert consulting services at competitive rates, with flexible pricing options including hourly, project-based, and retainer arrangements. Transparent pricing that aligns with value delivered."
  ],
  videoUrl: [
    "Create a 1-2 minute professional introduction video highlighting your key expertise areas, past successes, and how you help clients achieve their goals. Focus on your unique value proposition and professional presence.",
    "Record a brief video showcasing your communication skills and professional approach. Include specific examples of how you've helped clients succeed and what makes you the right choice for their needs.",
    "Develop a professional video introduction that demonstrates your expertise and personality. Share your approach to solving client challenges and why businesses choose to work with you."
  ]
};

// Debounce function
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Generate AI suggestion using OpenAI API
async function generateAISuggestion(fieldName: string, inputValue: string): Promise<string> {
  try {
        // Specialized prompts for different field types
    let prompt = '';
    
    if (fieldName === 'bio') {
      prompt = `Act as a professional bio writer for a consultant marketplace. Given the expert's bio input: "${inputValue}", write an enhanced, compelling professional bio that:

      - Introduces the person professionally and personally
      - Highlights their unique skills, expertise, and value proposition
      - Shows what makes them different from other consultants
      - Focuses on their approach, methodology, and personal qualities
      - Uses a professional yet approachable tone
      - Is client-focused and results-oriented
      
      IMPORTANT: Write ONLY bio content. Do NOT include work experience details, job history, or specific project examples as those belong in separate experience fields.
      
      Write the actual enhanced bio content, not suggestions or advice.`;
    } else if (fieldName === 'experience') {
      prompt = `Act as a professional experience writer for a consultant marketplace. Given the expert's experience description: "${inputValue}", write an enhanced, impactful experience description that:

      - Highlights specific achievements and measurable results
      - Quantifies impact with numbers, percentages, or metrics
      - Demonstrates value delivered to clients or organizations
      - Shows problem-solving abilities and strategic thinking
      - Uses action verbs and professional language
      - Focuses on outcomes and client benefits
      
      Write the actual enhanced experience content, not suggestions or advice.`;
    } else if (fieldName === 'videoUrl') {
      prompt = `Act as a video content consultant for a consultant marketplace. Given the expert's video URL or description: "${inputValue}", provide specific guidance on creating professional video content that:

      - Introduces the consultant professionally
      - Highlights key expertise and value proposition
      - Shows personality and communication skills
      - Provides clear, actionable video creation tips
      - Focuses on what clients want to see in consultant videos
      
      Write the actual enhanced video guidance content, not suggestions or advice.`;
    } else if (fieldName === 'positioningStatement') {
      prompt = `Act as a professional positioning statement writer for a consultant marketplace. Given the expert's positioning statement: "${inputValue}", write an enhanced, compelling positioning statement that:

      - Captures their unique value proposition in one powerful sentence
      - Differentiates them from other consultants in their field
      - Uses strong, action-oriented language
      - Focuses on client benefits and outcomes
      - Maintains a professional yet approachable tone
      - Is concise and memorable
      
      CRITICAL: The response must be UNDER 200 WORDS. Count your words carefully and ensure the final statement is concise and impactful.
      
      Write the actual enhanced positioning statement, not suggestions or advice.`;
    } else {
      prompt = `Act as a professional copywriter for a consultant marketplace. Given the expert's input for ${fieldName}: "${inputValue}", write an enhanced, professional version that improves clarity, professionalism, and client appeal. Write the actual enhanced content, not suggestions or advice. Keep the tone professional, friendly, and client-focused.`;
    }

    const response = await fetch('/api/ai/suggestions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        fieldName,
        inputValue
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('AI Suggestions API Error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData
      });
      throw new Error(errorData.error || `Failed to generate AI suggestion (${response.status})`);
    }

    const data = await response.json();
    return data.suggestion || 'Consider improving clarity and adding specific examples.';
  } catch (error) {
    console.error('AI suggestion error:', error);
    throw error;
  }
}

// Custom hook for AI suggestions
export function useAISuggestions(fieldName: string, inputValue: string, debounceMs: number = 1000) {
  const [suggestion, setSuggestion] = useState<AISuggestion>({
    text: '',
    loading: false,
    error: null
  });

  const [shouldFetch, setShouldFetch] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<Record<string, string>>({});

  // Create a unique key for this field and input combination
  const contentKey = `${fieldName}:${inputValue.trim()}`;

  // Debounced function to trigger AI suggestion
  const debouncedFetch = useCallback(
    debounce(async (value: string) => {
      if (!value || value.trim().length < 10) {
        setSuggestion({ text: '', loading: false, error: null });
        return;
      }

      // Check if we already have generated content for this input
      const key = `${fieldName}:${value.trim()}`;
      if (generatedContent[key]) {
        setSuggestion({
          text: generatedContent[key],
          loading: false,
          error: null
        });
        return;
      }

      setSuggestion(prev => ({ ...prev, loading: true, error: null }));

      try {
        const aiSuggestion = await generateAISuggestion(fieldName, value);
        
        // Store the generated content
        setGeneratedContent(prev => ({
          ...prev,
          [key]: aiSuggestion
        }));
        
        setSuggestion({
          text: aiSuggestion,
          loading: false,
          error: null
        });
      } catch (error) {
        // Use fallback suggestion on error
        const fallbacks = FALLBACK_SUGGESTIONS[fieldName] || FALLBACK_SUGGESTIONS.bio;
        const randomFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        
        // Store the fallback content too
        setGeneratedContent(prev => ({
          ...prev,
          [key]: randomFallback
        }));
        
        setSuggestion({
          text: randomFallback,
          loading: false,
          error: 'Using fallback suggestion'
        });
      }
    }, debounceMs),
    [fieldName, debounceMs, generatedContent]
  );

  // Only trigger when manually requested, not automatically
  useEffect(() => {
    // Clear suggestion if input is too short
    if (!inputValue || inputValue.trim().length < 10) {
      setSuggestion({ text: '', loading: false, error: null });
    }
  }, [inputValue]);

  // Function to manually trigger suggestion
  const triggerSuggestion = useCallback(() => {
    if (inputValue.trim().length >= 10) {
      if (generatedContent[contentKey]) {
        setSuggestion({
          text: generatedContent[contentKey],
          loading: false,
          error: null
        });
      } else {
        setSuggestion(prev => ({ ...prev, loading: true, error: null }));
        debouncedFetch(inputValue);
      }
    }
  }, [inputValue, debouncedFetch, contentKey, generatedContent]);

  // Function to clear suggestion
  const clearSuggestion = useCallback(() => {
    setSuggestion({ text: '', loading: false, error: null });
    setShouldFetch(false);
  }, []);

  return {
    suggestion,
    triggerSuggestion,
    clearSuggestion,
    setShouldFetch
  };
} 