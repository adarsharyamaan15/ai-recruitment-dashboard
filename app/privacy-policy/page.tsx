import { BRAND } from "@/lib/brand";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-center">Privacy Policy</h1>
        <p className="mb-8 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Template text shipped with {BRAND.name}. If you operate a public deployment, replace this page with terms
          reviewed for your organisation and jurisdiction.
        </p>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">1. Introduction</h2>
          <p>
            The operator of this {BRAND.name} deployment ("we", "us", or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website and services.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">2. Information We Collect</h2>
          <ul className="list-disc ml-6">
            <li>Personal identification information (name, email address, phone number, etc.)</li>
            <li>Usage data (pages visited, time spent, etc.)</li>
            <li>Cookies and tracking technologies</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">3. How We Use Your Information</h2>
          <ul className="list-disc ml-6">
            <li>To provide and maintain our services</li>
            <li>To improve user experience and our offerings</li>
            <li>To communicate with you about updates, offers, and support</li>
            <li>To comply with legal obligations</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">4. Cookies & Tracking</h2>
          <p>
            We use cookies and similar tracking technologies to track activity on our service and hold certain information. You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">5. Third-Party Services</h2>
          <p>
            We may employ third-party companies and individuals to facilitate our service, provide the service on our behalf, or assist us in analyzing how our service is used. These third parties have access to your personal information only to perform these tasks on our behalf and are obligated not to disclose or use it for any other purpose.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">6. Data Security</h2>
          <p>
            We implement reasonable security measures to protect your information. However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">7. Your Rights</h2>
          <ul className="list-disc ml-6">
            <li>Access, update, or delete your personal information</li>
            <li>Opt-out of marketing communications</li>
            <li>Request data portability</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">8. Changes to This Policy</h2>
          <p>
            We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">9. Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact the operator of this deployment. For questions about the open-source software itself, open an issue on <a href={BRAND.issuesUrl} className="text-blue-600 underline">GitHub</a>.
          </p>
        </section>
        <section className="text-xs text-gray-500 mt-8">
          <p>
            This Privacy Policy is for informational purposes only and does not constitute legal advice. For specific legal advice, please consult a qualified attorney.
          </p>
        </section>
      </div>
    </main>
  );
} 