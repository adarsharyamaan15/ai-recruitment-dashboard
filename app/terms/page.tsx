import { BRAND } from "@/lib/brand";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-center">Terms of Service</h1>
        <p className="mb-8 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Template text shipped with {BRAND.name}. If you operate a public deployment, replace this page with terms
          reviewed for your organisation and jurisdiction.
        </p>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">1. Acceptance of Terms</h2>
          <p>
            By accessing or using this {BRAND.name} deployment (operated by the organisation that hosts it, "we", "us", or "our"), you agree to be bound by these Terms of Service. If you do not agree, please do not use our services.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">2. Use of Service</h2>
          <ul className="list-disc ml-6">
            <li>You must be at least 18 years old to use our services.</li>
            <li>You agree not to misuse the service or help anyone else do so.</li>
            <li>All information you provide must be accurate and up to date.</li>
          </ul>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">3. Intellectual Property</h2>
          <p>
            All content, trademarks, and data on this site, including but not limited to software, databases, text, graphics, icons, and hyperlinks are the property of the operator or its licensors; the underlying open-source software is licensed under the MIT License and are protected by intellectual property laws.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">4. Disclaimers</h2>
          <p>
            Our services are provided "as is" and "as available" without warranties of any kind, either express or implied. We do not guarantee that the service will be uninterrupted, secure, or error-free.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">5. Limitation of Liability</h2>
          <p>
            To the maximum extent permitted by law, the operator and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">6. Indemnification</h2>
          <p>
            You agree to indemnify and hold harmless the operator, its officers, directors, employees, and agents from and against any claims, damages, obligations, losses, liabilities, costs, or debt arising from your use of the service or violation of these terms.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">7. Governing Law</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which the operator is established, without regard to its conflict of law provisions.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">8. Changes to Terms</h2>
          <p>
            We reserve the right to update or change these Terms at any time. Continued use of the service after any such changes constitutes your acceptance of the new Terms.
          </p>
        </section>
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">9. Contact Us</h2>
          <p>
            If you have any questions about these Terms, please contact the operator of this deployment. For questions about the open-source software itself, open an issue on <a href={BRAND.issuesUrl} className="text-blue-600 underline">GitHub</a>.
          </p>
        </section>
        <section className="text-xs text-gray-500 mt-8">
          <p>
            These Terms of Service are for informational purposes only and do not constitute legal advice. For specific legal advice, please consult a qualified attorney.
          </p>
        </section>
      </div>
    </main>
  );
} 