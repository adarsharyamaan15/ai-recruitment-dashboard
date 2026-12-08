import React from "react";

export default function TimesheetPage() {
  return (
    <div className="p-4 lg:p-8">
      <h1 className="text-2xl lg:text-3xl font-bold mb-2">Timesheet</h1>
      <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">View all expert-client timesheet records. Filter by expert, client, date, and status. (Read-only for now.)</p>
      <div className="border rounded-lg p-4 lg:p-8 text-center text-gray-400">
        <p className="text-sm lg:text-base">No entries yet. Start by initiating a timesheet via chat or dashboard.</p>
      </div>
    </div>
  );
} 