import { mockDb } from "../mock-db/index.js"
import { createCrudService } from "./mockApiClient.js"
import { applyDocumentationStart } from "../features/center-documents/centerDocumentationStore.js"
import { denormalize } from "../mock-db/shared/normalize.js"

const projectCrud = createCrudService("projects")

export const projectService = {
  ...projectCrud,
  async list(options = {}) {
    const { status, ...filters } = options.filters || {}
    const response = await projectCrud.list({ ...options, filters })
    const projects = await applyDocumentationStart(response.data)
    const data = status ? projects.filter((project) => [].concat(status).includes(project.status)) : projects
    return { ...response, data, meta: { ...response.meta, count: data.length } }
  },
  async getById(id, options) {
    const response = await projectCrud.getById(id, options)
    if (!response.data) return response
    const [data] = await applyDocumentationStart([response.data])
    return { ...response, data }
  },
  async getProjectWorkspace(projectId, options = {}) {
    const project = await projectService.getById(projectId, { ...options, include: ["fundingAgency"] })
    const centers = denormalize(mockDb.centers).filter((center) => center.projectId === projectId)
    const batches = denormalize(mockDb.batches).filter((batch) => batch.projectId === projectId)
    return { data: { project: project.data, centers, batches } }
  },
}
