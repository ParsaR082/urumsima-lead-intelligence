import { globalOpportunityMonitoringEngine } from '../src/modules/project-discovery/monitoring/monitoring-engine';
import prisma from '../src/lib/db/prisma';

async function testCheck() {
  console.log('--- Checking Divar Projects ---');
  const divarResult = await globalOpportunityMonitoringEngine.executeSourceCheck('divar-projects');
  console.log('Divar Result:', divarResult);

  console.log('\n--- Checking Karlancer Telegram ---');
  const karlResult = await globalOpportunityMonitoringEngine.executeSourceCheck('karlancer-telegram');
  console.log('Karlancer Result:', karlResult);

  console.log('\n--- Checking RemoteOK ---');
  const roResult = await globalOpportunityMonitoringEngine.executeSourceCheck('remoteok-projects');
  console.log('RemoteOK Result:', roResult);

  console.log('\n--- Checking Upgraded Freelancer ---');
  const flResult = await globalOpportunityMonitoringEngine.executeSourceCheck('freelancer-projects');
  console.log('Freelancer Result:', flResult);

  const newTotal = await prisma.opportunity.count();
  const qualifiedTotal = await prisma.opportunity.count({ where: { status: { in: ['QUALIFIED', 'HIGH_PRIORITY'] } } });
  const directTotal = await prisma.opportunity.count({ where: { hasDirectContact: true } });

  console.log('\n--- SUMMARY ---');
  console.log({ newTotal, qualifiedTotal, directTotal });

  await prisma.$disconnect();
  process.exit(0);
}

testCheck().catch(err => {
  console.error('Error during check:', err);
  process.exit(1);
});
