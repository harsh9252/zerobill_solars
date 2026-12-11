-- Update CMS pages with actual content (replacing PLACEHOLDER)
-- Run with: npm run seed -- 006

-- Terms & Conditions
UPDATE cms_pages SET 
  title = 'Terms & Conditions',
  body = '<div class="cms-content">
<h1>Terms & Conditions</h1>
<p class="effective-date"><em>Last Updated: December 8, 2026</em></p>

<h2>1. Introduction</h2>
<p>Welcome to ZBE (Zero Bill Energy), a solar marketplace platform operated by Eleva8CXM Pvt. Ltd. By accessing or using our platform, you agree to be bound by these Terms & Conditions.</p>

<h2>2. Definitions</h2>
<ul>
  <li><strong>Platform:</strong> The ZBE web application and associated services</li>
  <li><strong>Customer:</strong> Individual or business seeking solar installation services</li>
  <li><strong>Vendor:</strong> Verified solar installation company registered on the platform</li>
  <li><strong>Requirement:</strong> Customer''s solar installation request submitted on the platform</li>
  <li><strong>Bid:</strong> Vendor''s proposal in response to a customer requirement</li>
  <li><strong>Project:</strong> Contracted solar installation work between customer and vendor</li>
</ul>

<h2>3. User Accounts</h2>
<h3>3.1 Registration</h3>
<p>Users must register using a valid Indian mobile number (+91). One phone number can be used for both customer and vendor roles, but not simultaneously.</p>

<h3>3.2 Account Security</h3>
<p>You are responsible for maintaining the confidentiality of your OTP codes and account. ZBE will never ask for your OTP via phone call or unofficial channels.</p>

<h3>3.3 Prohibited Activities</h3>
<ul>
  <li>Creating multiple accounts to manipulate bidding or reviews</li>
  <li>Sharing contact information before bid finalization</li>
  <li>Posting false or misleading information</li>
  <li>Attempting to circumvent platform fees</li>
</ul>

<h2>4. For Customers</h2>
<h3>4.1 Requirement Submission</h3>
<p>All requirements must include accurate property details, electricity bills, and roof photos. ZBE reserves the right to reject requirements that are incomplete or inappropriate.</p>

<h3>4.2 Bid Comparison & Selection</h3>
<p>Customers must pay the bid unlock fee to view full vendor details. This fee is non-refundable once bids are unlocked.</p>

<h3>4.3 Project Finalization</h3>
<p>Once a bid is finalized, a binding agreement is created between customer and vendor. Cancellation may incur penalties as per the cancellation policy.</p>

<h3>4.4 Payments</h3>
<p>All payments must be made through the platform. Milestone payments are released to vendors based on project progress and customer approval.</p>

<h3>4.5 Completion OTP</h3>
<p>Customers must share the completion OTP with the vendor only after inspecting and approving the completed installation. This OTP releases the final payment.</p>

<h2>5. For Vendors</h2>
<h3>5.1 KYC Verification</h3>
<p>All vendors must complete KYC verification including GST, PAN, incorporation certificates, and address proof before bidding on requirements.</p>

<h3>5.2 Service Areas</h3>
<p>Vendors can only bid on requirements within their declared service areas. Eligibility rules apply based on project type (Residential, Commercial, Industrial).</p>

<h3>5.3 Bid Submission</h3>
<p>All bids must include mandatory details: panel brand, inverter brand, cable brand, and battery make (if applicable). Bids undergo ZBE admin verification before being visible to customers.</p>

<h3>5.4 Platform Fees</h3>
<p>ZBE charges a platform fee per kWp on all finalized projects. This fee is deducted from milestone settlements. Current rates are available in your vendor dashboard.</p>

<h3>5.5 Project Execution</h3>
<p>Vendors must adhere to agreed timelines, quality standards, and provide regular project updates. Failure to deliver may result in account suspension.</p>

<h3>5.6 Warranty & After-Sales</h3>
<p>Vendors are responsible for providing warranty support as committed in their bids. The Defect Liability Period (DLP) starts from project completion date.</p>

<h2>6. Platform Fees & Charges</h2>
<h3>6.1 Customer Fees</h3>
<ul>
  <li>Requirement Submission Fee: May apply for certain categories</li>
  <li>Bid Unlock Fee: One-time fee to view all vendor details</li>
</ul>

<h3>6.2 Vendor Fees</h3>
<ul>
  <li>Platform Fee: Charged per kWp on finalized projects</li>
  <li>Settlement: Net amount after deducting platform fee</li>
</ul>

<h3>6.3 Payment Processing</h3>
<p>ZBE uses third-party payment gateways. Transaction fees may apply. All prices are in Indian Rupees (₹).</p>

<h2>7. Bidding & Finalization Process</h2>
<h3>7.1 Bidding Period</h3>
<p>Requirements are open for bidding for a fixed period (typically 10 days). ZBE may extend deadlines if no bids are received.</p>

<h3>7.2 Bid Visibility</h3>
<p>One bid is fully visible to the customer. Other bids are masked until the bid unlock fee is paid.</p>

<h3>7.3 Finalization</h3>
<p>Customers can finalize one winning bid. All other vendors are notified. The requirement is closed and a project is created.</p>

<h2>8. Project Execution & Milestones</h2>
<h3>8.1 Milestone Structure</h3>
<p>Projects follow milestone-based payments defined by property type (Residential, Commercial, Industrial). Percentages and stages are pre-configured.</p>

<h3>8.2 Milestone Completion</h3>
<p>Vendors mark milestones as complete with photos and documentation. Customers approve and release payments.</p>

<h3>8.3 Project Delays</h3>
<p>Vendors must notify customers of any delays. Repeated delays may result in penalties or project reassignment.</p>

<h2>9. Reviews & Ratings</h2>
<h3>9.1 Review Eligibility</h3>
<p>Only customers with completed projects can post reviews. Reviews must be honest and based on actual experience.</p>

<h3>9.2 Vendor Responses</h3>
<p>Vendors can reply to reviews once. Reviews cannot be deleted but may be flagged for moderation.</p>

<h3>9.3 Review Editing</h3>
<p>Customers can edit reviews within 7 days of posting. After this window, reviews become permanent.</p>

<h2>10. Defect Liability Period (DLP)</h2>
<h3>10.1 DLP Duration</h3>
<p>All projects have a 12-month DLP starting from completion date. Vendors must address genuine defects during this period.</p>

<h3>10.2 DLP Requests</h3>
<p>Customers can raise DLP requests through the platform. Vendors have a fixed time to respond and resolve.</p>

<h3>10.3 Escalation</h3>
<p>Unresolved DLP requests can be escalated to ZBE admin for mediation.</p>

<h2>11. Disputes & Resolution</h2>
<h3>11.1 Direct Resolution</h3>
<p>Users are encouraged to resolve disputes directly through the platform chat.</p>

<h3>11.2 ZBE Mediation</h3>
<p>ZBE admin can mediate disputes and make binding decisions based on evidence provided.</p>

<h3>11.3 Refunds</h3>
<p>Refunds are issued only in cases of proven vendor fraud, project cancellation before work begins, or as decided by ZBE admin.</p>

<h2>12. Privacy & Data Protection</h2>
<h3>12.1 Data Collection</h3>
<p>ZBE collects personal information necessary to operate the platform. See our Privacy Policy for details.</p>

<h3>12.2 Data Security</h3>
<p>We use industry-standard security measures to protect your data. However, no system is 100% secure.</p>

<h3>12.3 Data Sharing</h3>
<p>Customer electricity bills are visible only to the customer and ZBE admin, never to vendors. Contact details are shared only after bid finalization.</p>

<h2>13. Intellectual Property</h2>
<h3>13.1 Platform Content</h3>
<p>All content on the ZBE platform, including logos, text, and design, is owned by Eleva8CXM Pvt. Ltd.</p>

<h3>13.2 User Content</h3>
<p>By uploading content (photos, documents, reviews), you grant ZBE a license to use, display, and store this content for platform operations.</p>

<h2>14. Liability & Disclaimers</h2>
<h3>14.1 Platform Role</h3>
<p>ZBE is a marketplace connecting customers and vendors. We do not perform installations or guarantee work quality.</p>

<h3>14.2 Vendor Liability</h3>
<p>Vendors are solely responsible for their work, warranties, and compliance with regulations.</p>

<h3>14.3 Limitation of Liability</h3>
<p>ZBE''s liability is limited to the platform fees paid. We are not liable for indirect, consequential, or punitive damages.</p>

<h2>15. Termination</h2>
<h3>15.1 Account Suspension</h3>
<p>ZBE may suspend or terminate accounts for violations of these terms, fraudulent activity, or at our discretion.</p>

<h3>15.2 User-Initiated Deletion</h3>
<p>Users can request account deletion. Active projects must be completed or cancelled first.</p>

<h2>16. Changes to Terms</h2>
<p>ZBE may update these Terms & Conditions at any time. Users will be notified of significant changes. Continued use of the platform constitutes acceptance of updated terms.</p>

<h2>17. Governing Law</h2>
<p>These terms are governed by the laws of India. Disputes shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra.</p>

<h2>18. Contact Us</h2>
<p>For questions about these terms, contact us at:</p>
<ul>
  <li><strong>Email:</strong> support@zbe.com</li>
  <li><strong>Phone:</strong> +91-XXXXXXXXXX</li>
  <li><strong>Address:</strong> Eleva8CXM Pvt. Ltd., Mumbai, Maharashtra, India</li>
</ul>
</div>'
WHERE slug = 'terms';

-- Privacy Policy
UPDATE cms_pages SET 
  title = 'Privacy Policy',
  body = '<div class="cms-content">
<h1>Privacy Policy</h1>
<p class="effective-date"><em>Last Updated: December 8, 2026</em></p>

<h2>1. Introduction</h2>
<p>Eleva8CXM Pvt. Ltd. ("we", "us", "ZBE") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the ZBE platform.</p>

<h2>2. Information We Collect</h2>
<h3>2.1 Personal Information</h3>
<ul>
  <li>Name, phone number, email address</li>
  <li>Date of birth, gender (optional)</li>
  <li>Address and location data</li>
  <li>Profile photos/avatars</li>
</ul>

<h3>2.2 Business Information (Vendors)</h3>
<ul>
  <li>Company name, GST number, PAN</li>
  <li>Bank account details</li>
  <li>Incorporation certificates</li>
  <li>Service areas and brand partnerships</li>
</ul>

<h3>2.3 Project Information</h3>
<ul>
  <li>Property details (roof type, area, ownership)</li>
  <li>Electricity consumption data and bills</li>
  <li>Photos and documents</li>
  <li>Project progress updates</li>
</ul>

<h3>2.4 Usage Data</h3>
<ul>
  <li>IP address, browser type, device information</li>
  <li>Pages visited, time spent, actions taken</li>
  <li>Search queries and filters used</li>
</ul>

<h2>3. How We Use Your Information</h2>
<p>We use collected information to:</p>
<ul>
  <li>Provide and operate the ZBE platform</li>
  <li>Match customers with eligible vendors</li>
  <li>Process payments and settlements</li>
  <li>Send notifications about bids, projects, and payments</li>
  <li>Verify user identity and prevent fraud</li>
  <li>Improve platform features and user experience</li>
  <li>Comply with legal obligations</li>
</ul>

<h2>4. Information Sharing & Disclosure</h2>
<h3>4.1 With Vendors (After Bid Finalization)</h3>
<p>When a customer finalizes a bid, we share necessary contact and project details with the winning vendor to execute the installation.</p>

<h3>4.2 With Payment Processors</h3>
<p>Payment information is shared with third-party payment gateways (Razorpay, etc.) to process transactions.</p>

<h3>4.3 With Service Providers</h3>
<p>We may share data with service providers for SMS, email, storage, and analytics services under strict confidentiality agreements.</p>

<h3>4.4 Legal Requirements</h3>
<p>We may disclose information if required by law, court order, or government authority.</p>

<h3>4.5 Business Transfers</h3>
<p>In case of merger, acquisition, or sale of assets, user data may be transferred as part of the transaction.</p>

<h2>5. Data Security</h2>
<p>We implement industry-standard security measures including:</p>
<ul>
  <li>HTTPS encryption for data transmission</li>
  <li>Secure password hashing</li>
  <li>Access controls and authentication</li>
  <li>Regular security audits</li>
</ul>
<p><strong>Important:</strong> No system is 100% secure. Users are responsible for keeping their OTP codes confidential.</p>

<h2>6. Data Retention</h2>
<p>We retain your information as long as your account is active or as needed to provide services. After account deletion, we may retain certain data for legal compliance, dispute resolution, or fraud prevention.</p>

<h2>7. Your Rights & Choices</h2>
<h3>7.1 Access & Correction</h3>
<p>You can view and update your profile information at any time through your account settings.</p>

<h3>7.2 Notification Preferences</h3>
<p>You can manage SMS, email, and push notification preferences in your account settings.</p>

<h3>7.3 Account Deletion</h3>
<p>You can request account deletion. Active projects must be completed or cancelled first. Some data may be retained for legal purposes.</p>

<h3>7.4 Data Portability</h3>
<p>You can request a copy of your data in machine-readable format by contacting support.</p>

<h2>8. Cookies & Tracking</h2>
<p>We use cookies and similar technologies to:</p>
<ul>
  <li>Remember your login session</li>
  <li>Understand usage patterns</li>
  <li>Personalize your experience</li>
</ul>
<p>You can disable cookies in your browser settings, but this may affect platform functionality.</p>

<h2>9. Third-Party Links</h2>
<p>Our platform may contain links to third-party websites (vendor websites, payment gateways). We are not responsible for the privacy practices of these third parties.</p>

<h2>10. Children''s Privacy</h2>
<p>ZBE is not intended for users under 18 years of age. We do not knowingly collect information from minors.</p>

<h2>11. International Users</h2>
<p>ZBE operates in India. By using the platform, you consent to the transfer and processing of your data in India.</p>

<h2>12. Changes to Privacy Policy</h2>
<p>We may update this Privacy Policy from time to time. Significant changes will be communicated via email or in-app notification. Continued use after changes constitutes acceptance.</p>

<h2>13. Contact Us</h2>
<p>For privacy-related questions or to exercise your rights:</p>
<ul>
  <li><strong>Email:</strong> privacy@zbe.com</li>
  <li><strong>Data Protection Officer:</strong> dpo@zbe.com</li>
  <li><strong>Address:</strong> Eleva8CXM Pvt. Ltd., Mumbai, Maharashtra, India</li>
</ul>
</div>'
WHERE slug = 'privacy';

-- Help & Support
UPDATE cms_pages SET 
  title = 'Help & Support',
  body = '<div class="cms-content">
<h1>Help & Support</h1>

<h2>Frequently Asked Questions</h2>

<h3>For Customers</h3>

<h4>1. How do I submit a requirement?</h4>
<p>Log in, go to your dashboard, and click "Post New Requirement". Fill in property details, upload electricity bills and roof photos, then submit for admin review.</p>

<h4>2. When will vendors start bidding?</h4>
<p>Once ZBE admin approves your requirement (usually within 24-48 hours), it becomes visible to eligible vendors who can submit bids during the bidding period.</p>

<h4>3. How do I compare bids?</h4>
<p>One bid is fully visible. To view all vendor details and compare bids, pay the bid unlock fee. This is a one-time fee per requirement.</p>

<h4>4. Can I cancel my requirement?</h4>
<p>Yes, you can cancel before finalizing a bid. After finalization, cancellation may incur penalties based on project progress.</p>

<h4>5. How do I make payments?</h4>
<p>Payments are made through the platform in milestones. Each milestone must be approved before payment is released to the vendor.</p>

<h4>6. What is the completion OTP?</h4>
<p>After installation, you receive a completion OTP. Share it with the vendor only after inspecting and approving the work. This releases the final payment.</p>

<h3>For Vendors</h3>

<h4>1. How do I get verified?</h4>
<p>Complete your business profile, upload KYC documents (GST, PAN, incorporation certificate), and submit for review. Verification typically takes 2-3 business days.</p>

<h4>2. Why can''t I see certain requirements?</h4>
<p>Requirements are filtered by your service areas and eligibility rules (Residential: same city, Commercial: same state, Industrial: nationwide).</p>

<h4>3. How long does bid verification take?</h4>
<p>Admin verifies bids within 24 hours. Ensure all mandatory fields (panel brand, inverter brand, cable brand, battery make if applicable) are filled.</p>

<h4>4. How do I receive payments?</h4>
<p>Milestone payments are credited to your ZBE wallet after customer approval. You can withdraw to your bank account from the wallet page.</p>

<h4>5. What is the platform fee?</h4>
<p>ZBE charges a fee per kWp on finalized projects. The exact rate is visible in your vendor dashboard and is deducted from milestone settlements.</p>

<h4>6. How do I handle DLP requests?</h4>
<p>Customers can raise defect requests within 12 months of completion. Respond promptly and resolve genuine issues to maintain your rating.</p>

<h3>Contact Support</h3>

<h4>Email Support</h4>
<p><strong>General:</strong> support@zbe.com<br>
<strong>Vendor KYC:</strong> vendor@zbe.com<br>
<strong>Payments:</strong> finance@zbe.com</p>

<h4>Phone Support</h4>
<p><strong>Customer Care:</strong> +91-XXXXXXXXXX<br>
<strong>Hours:</strong> Monday - Saturday, 9:00 AM - 6:00 PM IST</p>

<h4>Chat Support</h4>
<p>Use the in-platform chat for project-related communication between customers and vendors. For technical issues, contact support via email.</p>

<h3>Report Issues</h3>
<p>To report bugs, fraud, or policy violations, email: abuse@zbe.com</p>
</div>'
WHERE slug = 'help';

