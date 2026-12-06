/**
 * [TSA:FICHIER] search.js
 * RÔLE      : Passerelle serverless Vercel/Node qui délègue /api/agent/search
 *             vers ts-agent-01/api/searchResources.ts.
 * DÉPEND DE : ../ts-agent-01/api/searchResources.ts
 */
import searchResourcesHandler from '../ts-agent-01/api/searchResources.ts'

export default searchResourcesHandler
