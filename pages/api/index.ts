import { middleware, CommerceAPI, getCommerceAPI as integrationGetCommerceAPI } from '@amplience/dc-integration-middleware'
import { adaptCommerceApi } from '../../lib/commerceApiAdapter'

// add the /api route
export default middleware

let configuredApi: CommerceAPI
const initCommerceApi = async (config: any) => {
    if (!configuredApi) {
        configuredApi = adaptCommerceApi(
            await integrationGetCommerceAPI(config)
        )
    }
    return configuredApi
}

export { initCommerceApi }
