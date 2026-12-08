/**
 * Formats message content for preview display
 * Handles special message types (JSON) and returns human-readable previews
 */
export function formatMessagePreview(content: string | null | undefined, messageType?: string): string {
  if (!content) {
    return '';
  }

  // If message type is provided, use it to determine the format
  if (messageType) {
    return formatByType(content, messageType);
  }

  // Try to parse as JSON
  try {
    const parsed = JSON.parse(content);
    
    // Handle different special message types
    if (parsed.type === 'project_proposal') {
      return `📋 Project Proposal: ${parsed.title || 'New proposal'}`;
    } else if (parsed.type === 'timesheet') {
      return `⏰ Timesheet submitted for ${parsed.projectName || 'project'}`;
    } else if (parsed.type === 'file') {
      return `📎 File: ${parsed.fileName || 'attachment'}`;
    } else if (parsed.type === 'google_meet') {
      return `📹 Google Meet: ${parsed.title || 'Video call'}`;
    } else if (parsed.type === 'job_details') {
      return `💼 Job Details: ${parsed.title || 'Job information'}`;
    } else if (parsed.type === 'system') {
      // System messages might have a readable message
      return parsed.message || parsed.content || 'System notification';
    } else if (parsed.type === 'proposal_response') {
      return parsed.content || 'Proposal response';
    } else if (parsed.type === 'acceptance_intent') {
      return `✅ Acceptance Intent: ${parsed.title || 'Project acceptance'}`;
    } else if (parsed.type === 'counter_proposal') {
      return `🔄 Counter Proposal: ${parsed.title || 'Modified proposal'}`;
    } else if (parsed.type === 'project_commencement') {
      return `🚀 Project Commencement: ${parsed.title || 'Project started'}`;
    } else if (parsed.type === 'security_payment') {
      return `💳 Security Payment: ${parsed.title || 'Payment request'}`;
    } else if (parsed.type === 'deliverable') {
      return `📦 Deliverable: ${parsed.title || 'New deliverable'}`;
    } else if (parsed.type === 'timesheet_approval') {
      return `✅ Timesheet Approval: ${parsed.projectName || 'Timesheet'}`;
    } else if (parsed.type === 'timesheet_rejection') {
      return `❌ Timesheet Rejection: ${parsed.projectName || 'Timesheet'}`;
    }
    
    // If it's a JSON object with a title, use that
    if (parsed.title) {
      return parsed.title;
    }
    
    // If it's a JSON object with a message, use that
    if (parsed.message) {
      return parsed.message;
    }
    
    // If it's a special type but we don't have a handler, return a generic message
    if (parsed.type) {
      const typeLabel = parsed.type
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (l: string) => l.toUpperCase());
      return `📄 ${typeLabel}`;
    }
    
    // If it's JSON but doesn't match any pattern, return a generic message
    return 'Special message';
  } catch (error) {
    // If it's not JSON, return the original message (truncated if too long)
    if (content.length > 100) {
      return content.substring(0, 100) + '...';
    }
    return content;
  }
}

/**
 * Formats message by type (when type is known from message.type field)
 */
function formatByType(content: string, type: string): string {
  try {
    const parsed = JSON.parse(content);
    
    switch (type) {
      case 'project_proposal':
        return `📋 Project Proposal: ${parsed.title || 'New proposal'}`;
      case 'timesheet':
        return `⏰ Timesheet: ${parsed.projectName || 'Project'}`;
      case 'file':
        return `📎 File: ${parsed.fileName || 'attachment'}`;
      case 'google_meet':
        return `📹 Google Meet: ${parsed.title || 'Video call'}`;
      case 'job_details':
        return `💼 Job Details: ${parsed.title || 'Job information'}`;
      case 'system':
        return parsed.message || parsed.content || 'System notification';
      case 'proposal_response':
        return parsed.content || 'Proposal response';
      case 'acceptance_intent':
        return `✅ Acceptance Intent: ${parsed.title || 'Project acceptance'}`;
      case 'counter_proposal':
        return `🔄 Counter Proposal: ${parsed.title || 'Modified proposal'}`;
      case 'project_commencement':
        return `🚀 Project Commencement: ${parsed.title || 'Project started'}`;
      case 'security_payment':
        return `💳 Security Payment: ${parsed.title || 'Payment request'}`;
      case 'deliverable':
        return `📦 Deliverable: ${parsed.title || 'New deliverable'}`;
      case 'timesheet_approval':
        return `✅ Timesheet Approved: ${parsed.projectName || 'Timesheet'}`;
      case 'timesheet_rejection':
        return `❌ Timesheet Rejected: ${parsed.projectName || 'Timesheet'}`;
      default:
        // Try to extract title or message from parsed content
        if (parsed.title) return parsed.title;
        if (parsed.message) return parsed.message;
        if (parsed.content) return parsed.content;
        return `📄 ${type.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}`;
    }
  } catch (error) {
    // If parsing fails, return truncated content
    if (content.length > 100) {
      return content.substring(0, 100) + '...';
    }
    return content;
  }
}

