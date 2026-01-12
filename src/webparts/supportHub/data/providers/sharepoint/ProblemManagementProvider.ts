import { SPHttpClient } from "@microsoft/sp-http";
import { IProblem, IProblemFilter, ProblemStatus, IOperationResult, IPagedResult, IQueryOptions, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class ProblemManagementProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getProblems(filter?: IProblemFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IProblem>>> {
        try {
            const clauses: string[] = [];
            if (filter?.status?.length) {
                const vals = filter.status
                    .map((s) => `Status eq '${sanitizeODataString(String(s))}'`)
                    .join(" or ");
                clauses.push(`(${vals})`);
            }
            if (filter?.priority?.length) {
                const vals = filter.priority
                    .map((p) => `Priority eq '${sanitizeODataString(String(p))}'`)
                    .join(" or ");
                clauses.push(`(${vals})`);
            }
            if (filter?.searchText) {
                const search = sanitizeODataString(filter.searchText);
                clauses.push(`(substringof('${search}', Title) or substringof('${search}', Description))`);
            }
            if (filter?.affectedCIId) {
                const search = sanitizeODataString(filter.affectedCIId);
                clauses.push(`substringof('${search}', AffectedCIIds)`);
            }
            const filterQuery = clauses.length > 0 ? `$filter=${clauses.join(" and ")}&` : "";
            const top = options?.pageSize || 50;
            const orderBy = options?.orderBy || "Created";
            const orderDir = options?.orderDirection || "desc";
            const query = `${filterQuery}$select=*,Author/Id,Author/Title,Author/EMail&$expand=Author&$top=${top}&$orderby=${orderBy} ${orderDir}`;
            const response = await this.ctx.spHttpClient.get(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('Problems')/items?${query}`, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    console.warn(`[Resilient] Problems list not found or invalid schema (HTTP ${response.status})`);
                    return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const items = data.value.map((item: any) => ({
                id: item.Id.toString(),
                problemNumber: `PRB${item.Id}`,
                title: item.Title,
                description: item.Description,
                status: item.Status,
                priority: item.Priority,
                rootCause: item.RootCause,
                workaround: item.Workaround,
                incidentIds: [],
                affectedCIIds: item.AffectedCIIds
                    ? String(item.AffectedCIIds).trim().startsWith("[")
                        ? JSON.parse(String(item.AffectedCIIds))
                        : String(item.AffectedCIIds)
                            .split(",")
                            .map((x: string) => x.trim())
                    : [],
                knownError: item.KnownError,
                createdOn: item.Created,
                modifiedOn: item.Modified,
                createdBy: {
                    id: item.Author?.Id,
                    displayName: item.Author?.Title,
                    email: item.Author?.EMail || item.Author?.Email,
                },
            } as IProblem));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: false,
            });
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getProblem(id: string): Promise<IOperationResult<IProblem>> {
        try {
            const response = await this.ctx.spHttpClient.get(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('Problems')/items(${id})?$select=*,Author/Id,Author/Title,Author/EMail&$expand=Author`, SPHttpClient.configurations.v1);
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            return this.ctx.success({
                id: item.Id.toString(),
                problemNumber: `PRB${item.Id}`,
                title: item.Title,
                description: item.Description,
                status: item.Status,
                priority: item.Priority,
                rootCause: item.RootCause,
                workaround: item.Workaround,
                incidentIds: [],
                affectedCIIds: item.AffectedCIIds
                    ? String(item.AffectedCIIds).trim().startsWith("[")
                        ? JSON.parse(String(item.AffectedCIIds))
                        : String(item.AffectedCIIds)
                            .split(",")
                            .map((x: string) => x.trim())
                    : [],
                knownError: item.KnownError,
                createdOn: item.Created,
                modifiedOn: item.Modified,
                createdBy: {
                    id: item.Author?.Id,
                    displayName: item.Author?.Title,
                    email: item.Author?.EMail || item.Author?.Email,
                },
            } as IProblem);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createProblem(problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        try {
            const payload = {
                Title: problem.title,
                Description: problem.description,
                Status: problem.status || ProblemStatus.New,
                Priority: problem.priority,
                RootCause: problem.rootCause,
                Workaround: problem.workaround,
                KnownError: problem.knownError,
            };
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('Problems')/items`, SPHttpClient.configurations.v1, { body: JSON.stringify(payload) });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            return this.ctx.success({
                ...problem,
                id: item.Id.toString(),
            } as IProblem);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateProblem(id: string, problem: Partial<IProblem>): Promise<IOperationResult<IProblem>> {
        try {
            const payload: any = {};
            if (problem.title)
                payload.Title = problem.title;
            if (problem.description)
                payload.Description = problem.description;
            if (problem.status)
                payload.Status = problem.status;
            if (problem.priority)
                payload.Priority = problem.priority;
            if (problem.rootCause)
                payload.RootCause = problem.rootCause;
            if (problem.workaround)
                payload.Workaround = problem.workaround;
            if (problem.knownError !== undefined)
                payload.KnownError = problem.knownError;
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('Problems')/items(${id})`, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success({ ...problem, id } as IProblem);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteProblem(id: string): Promise<IOperationResult<void>> {
        try {
            const response = await this.ctx.spHttpClient.post(`${this.ctx.siteUrl}/_api/web/lists/getbytitle('Problems')/items(${id})`, SPHttpClient.configurations.v1, {
                headers: {
                    "X-HTTP-Method": "DELETE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.ctx.success(undefined);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
}
