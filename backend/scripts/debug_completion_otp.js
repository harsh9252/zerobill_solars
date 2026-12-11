import { pool, queryOne, query } from '../src/config/db.js';

/**
 * Debug script to check completion OTP status for a project
 * Usage: node backend/scripts/debug_completion_otp.js PROJECT_CODE
 */

async function debugCompletionOtp(projectCode) {
  try {
    console.log('🔍 Debugging Completion OTP for project:', projectCode);
    console.log('='.repeat(60));

    // 1. Check Project
    const project = await queryOne(
      `SELECT p.*, 
              cu.phone AS customer_phone, cu.full_name AS customer_name,
              v.company_name AS vendor_name, vu.phone AS vendor_phone
       FROM projects p
       JOIN users cu ON p.customer_id = cu.id
       JOIN vendors v ON p.vendor_id = v.id
       JOIN users vu ON v.user_id = vu.id
       WHERE p.project_code = ?`,
      [projectCode]
    );

    if (!project) {
      console.error('❌ Project not found:', projectCode);
      return;
    }

    console.log('\n📋 PROJECT DETAILS:');
    console.log('  ID:', project.id);
    console.log('  Code:', project.project_code);
    console.log('  Title:', project.title);
    console.log('  Status:', project.status);
    console.log('  Progress:', project.progress_pct + '%');
    console.log('  Customer:', project.customer_name, `(${project.customer_phone})`);
    console.log('  Vendor:', project.vendor_name, `(${project.vendor_phone})`);
    console.log('  Completion Requested:', project.completion_requested_at || 'Never');
    console.log('  Completed At:', project.completed_at || 'Not completed');

    // 2. Check Milestones
    const milestones = await query(
      `SELECT title, amount, status, is_final, completed_at
       FROM project_milestones
       WHERE project_id = ?
       ORDER BY sequence_number`,
      [project.id]
    );

    console.log('\n💰 MILESTONES:');
    milestones.forEach(m => {
      const icon = m.status === 'completed' ? '✅' : m.status === 'paid' ? '💵' : '⏳';
      console.log(`  ${icon} ${m.title}: ₹${m.amount} - ${m.status}${m.is_final ? ' (FINAL)' : ''}`);
    });

    const finalMilestone = milestones.find(m => m.is_final);
    const allCompleted = milestones.every(m => ['completed', 'paid', 'verified'].includes(m.status));

    console.log('\n  Final Milestone:', finalMilestone ? finalMilestone.title : 'Not found');
    console.log('  Final Milestone Status:', finalMilestone?.status || 'N/A');
    console.log('  All Milestones Completed:', allCompleted ? '✅ Yes' : '❌ No');

    // 3. Check OTPs
    const otps = await query(
      `SELECT id, created_at, expires_at, 
              (expires_at < NOW()) AS is_expired,
              attempts, max_attempts,
              (attempts >= max_attempts) AS is_locked,
              verified_at, invalidated_at,
              otp_encrypted
       FROM completion_otps
       WHERE project_id = ?
       ORDER BY id DESC`,
      [project.id]
    );

    console.log('\n🔐 COMPLETION OTPs:');
    if (otps.length === 0) {
      console.log('  ❌ No OTPs found for this project');
      console.log('  ⚠️  Vendor needs to click "Confirm Completion" button first!');
    } else {
      otps.forEach((otp, idx) => {
        console.log(`\n  OTP #${idx + 1} (ID: ${otp.id}):`);
        console.log('    Created:', otp.created_at);
        console.log('    Expires:', otp.expires_at);
        console.log('    Is Expired:', otp.is_expired ? '❌ Yes' : '✅ No');
        console.log('    Attempts:', otp.attempts, '/', otp.max_attempts);
        console.log('    Is Locked:', otp.is_locked ? '🔒 Yes' : '✅ No');
        console.log('    Verified:', otp.verified_at || '❌ Not verified');
        console.log('    Invalidated:', otp.invalidated_at || '✅ Active');
        console.log('    Has Encrypted OTP:', otp.otp_encrypted ? '✅ Yes' : '❌ No');
        
        const isActive = !otp.verified_at && !otp.invalidated_at && !otp.is_expired && !otp.is_locked;
        console.log('    Status:', isActive ? '✅ ACTIVE' : '❌ INACTIVE');
      });
    }

    // 4. Status Analysis
    console.log('\n' + '='.repeat(60));
    console.log('📊 ANALYSIS:');
    console.log('='.repeat(60));

    const hasActiveOtp = otps.some(otp => 
      !otp.verified_at && !otp.invalidated_at && !otp.is_expired && !otp.is_locked
    );

    if (project.status === 'completed') {
      console.log('✅ Project is already COMPLETED');
      console.log('   Completed at:', project.completed_at);
    } else if (project.status === 'completion_requested' && hasActiveOtp) {
      console.log('✅ EVERYTHING IS CORRECT!');
      console.log('   Status: completion_requested ✓');
      console.log('   Active OTP: Yes ✓');
      console.log('   Customer should see the OTP on their dashboard');
    } else if (project.status === 'completion_requested' && !hasActiveOtp) {
      console.log('⚠️  PARTIAL ISSUE:');
      console.log('   Status: completion_requested ✓');
      console.log('   Active OTP: No ✗');
      console.log('   👉 Vendor should click "Resend Completion OTP"');
    } else if (project.status !== 'completion_requested') {
      console.log('❌ PROBLEM FOUND:');
      console.log('   Current Status:', project.status);
      console.log('   Expected Status: completion_requested');
      console.log('');
      console.log('🔧 FIX:');
      console.log('   1. Vendor needs to complete all milestones');
      console.log('   2. Vendor clicks "Confirm Completion" button');
      console.log('   3. Modal opens: "Ready to Submit for Approval?"');
      console.log('   4. Vendor clicks "Yes, Continue"');
      console.log('   5. This will trigger POST /completion/{code}/request');
      console.log('   6. Backend will set status to "completion_requested" and generate OTP');
      
      if (allCompleted && finalMilestone?.status === 'completed') {
        console.log('');
        console.log('💡 MANUAL FIX (for testing):');
        console.log('   You can manually trigger completion request using:');
        console.log('   POST /api/completion/' + projectCode + '/request');
        console.log('   Headers: Authorization: Bearer <vendor_token>');
        console.log('   Body: { "note": "Installation completed" }');
      }
    }

    console.log('\n' + '='.repeat(60));

    // 5. Quick Actions
    if (project.status !== 'completion_requested' && project.status !== 'completed') {
      console.log('\n🚀 QUICK MANUAL FIX (Database):');
      console.log('   Run this SQL to manually set status (testing only):');
      console.log('');
      console.log('   UPDATE projects');
      console.log('   SET status = \'completion_requested\',');
      console.log('       completion_requested_at = NOW()');
      console.log(`   WHERE project_code = '${projectCode}';`);
      console.log('');
      console.log('   Then vendor needs to click "Request Completion" to generate OTP');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

const projectCode = process.argv[2];

if (!projectCode) {
  console.error('Usage: node backend/scripts/debug_completion_otp.js PROJECT_CODE');
  console.error('Example: node backend/scripts/debug_completion_otp.js PRJ-001');
  process.exit(1);
}

debugCompletionOtp(projectCode);
