/**
 * [TSA:FICHIER] verify-domain.js
 * RÔLE      : Passerelle serverless Vercel/Node qui délègue /api/agent/verify-domain
 *             vers ts-agent-01/api/verifyDomain.ts.
 * DÉPEND DE : ../ts-agent-01/api/verifyDomain.ts
 */
import verifyDomainHandler from '../ts-agent-01/api/verifyDomain.ts'

export default verifyDomainHandler
