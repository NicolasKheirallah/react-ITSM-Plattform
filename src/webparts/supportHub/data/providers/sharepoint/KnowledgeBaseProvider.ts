import { SPHttpClient } from "@microsoft/sp-http";
import { IKBArticle, IKBArticleFilter, IKBCategory, KBArticleStatus, IOperationResult, IPagedResult, IQueryOptions, } from "../../models";
import { sanitizeODataString } from "../../../utils/Sanitization";
import { ISharePointProviderContext } from "./SharePointBaseProvider";
export class KnowledgeBaseProvider {
    private ctx: ISharePointProviderContext;
    constructor(context: ISharePointProviderContext) {
        this.ctx = context;
    }
    public async getKBArticles(filter?: IKBArticleFilter, options?: IQueryOptions): Promise<IOperationResult<IPagedResult<IKBArticle>>> {
        try {
            const clauses: string[] = [];
            if (filter?.status?.length) {
                const vals = filter.status
                    .map((s) => `Status eq '${sanitizeODataString(String(s))}'`)
                    .join(" or ");
                clauses.push(`(${vals})`);
            }
            if (filter?.categoryId) {
                clauses.push(`CategoryId eq '${sanitizeODataString(filter.categoryId)}'`);
            }
            if (filter?.searchText) {
                const search = sanitizeODataString(filter.searchText);
                clauses.push(`(substringof('${search}', Title) or substringof('${search}', Content))`);
            }
            const filterQuery = clauses.length > 0 ? `&$filter=${clauses.join(" and ")}` : "";
            const top = options?.pageSize || 50;
            const orderBy = options?.orderBy || "Modified";
            const orderDir = options?.orderDirection || "desc";
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBArticles')/items?$select=*,Author/Id,Author/Title,Author/EMail&$expand=Author&$top=${top}&$orderby=${orderBy} ${orderDir}${filterQuery}`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success({ items: [], totalCount: 0, hasMore: false });
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const items = (data.value || []).map((item: any) => this.mapKBArticle(item));
            return this.ctx.success({
                items,
                totalCount: items.length,
                hasMore: !!data["odata.nextLink"],
            });
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getKBArticle(id: string): Promise<IOperationResult<IKBArticle>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBArticles')/items(${id})?$select=*,Author/Id,Author/Title,Author/EMail&$expand=Author`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404) {
                    return this.ctx.failure("NOT_FOUND", "Article not found");
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const item = await response.json();
            return this.ctx.success(this.mapKBArticle(item));
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async getKBCategories(): Promise<IOperationResult<IKBCategory[]>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBCategories')/items?$select=Id,Title,Description,IconName,SortOrder,ParentCategoryId,IsActive&$orderby=SortOrder asc`;
            const response = await this.ctx.spHttpClient.get(url, SPHttpClient.configurations.v1);
            if (!response.ok) {
                if (response.status === 404 || response.status === 400) {
                    return this.ctx.success([]);
                }
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            const categories = (data.value || []).map((item: any) => ({
                id: String(item.Id),
                title: item.Title,
                description: item.Description || "",
                iconName: item.IconName,
                sortOrder: item.SortOrder || 0,
                parentCategoryId: item.ParentCategoryId,
                isActive: item.IsActive !== false,
            })) as IKBCategory[];
            return this.ctx.success(categories);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async createKBArticle(article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBArticles')/items`;
            const payload = {
                Title: article.title,
                Content: article.content,
                Summary: article.summary,
                Category: article.category,
                CategoryId: article.categoryId,
                Status: article.status || KBArticleStatus.Draft,
                Tags: article.tags ? JSON.stringify(article.tags) : undefined,
                RelatedArticleIds: article.relatedArticleIds ? JSON.stringify(article.relatedArticleIds) : undefined,
                ViewCount: 0,
                HelpfulCount: 0,
                NotHelpfulCount: 0,
            };
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(this.ctx.cleanPayload(payload)),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                },
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            const data = await response.json();
            return this.ctx.success({
                ...article,
                id: String(data.Id),
                articleNumber: `KB${data.Id}`,
                viewCount: 0,
                helpfulCount: 0,
                notHelpfulCount: 0,
                createdOn: new Date().toISOString(),
                modifiedOn: new Date().toISOString(),
            } as IKBArticle);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async updateKBArticle(id: string, article: Partial<IKBArticle>): Promise<IOperationResult<IKBArticle>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBArticles')/items(${id})`;
            const payload: any = {};
            if (article.title)
                payload.Title = article.title;
            if (article.content)
                payload.Content = article.content;
            if (article.summary !== undefined)
                payload.Summary = article.summary;
            if (article.category)
                payload.Category = article.category;
            if (article.categoryId)
                payload.CategoryId = article.categoryId;
            if (article.status)
                payload.Status = article.status;
            if (article.tags)
                payload.Tags = JSON.stringify(article.tags);
            if (article.relatedArticleIds)
                payload.RelatedArticleIds = JSON.stringify(article.relatedArticleIds);
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
                body: JSON.stringify(this.ctx.cleanPayload(payload)),
                headers: {
                    Accept: "application/json;odata=nometadata",
                    "Content-Type": "application/json;odata=nometadata",
                    "X-HTTP-Method": "MERGE",
                    "IF-MATCH": "*",
                },
            });
            if (!response.ok) {
                return this.ctx.failure(`HTTP_${response.status}`, await response.text());
            }
            return this.getKBArticle(id);
        }
        catch (e: any) {
            return this.ctx.failure("SP_EXCEPTION", e.message);
        }
    }
    public async deleteKBArticle(id: string): Promise<IOperationResult<void>> {
        try {
            const url = `${this.ctx.siteUrl}/_api/web/lists/getbytitle('KBArticles')/items(${id})`;
            const response = await this.ctx.spHttpClient.post(url, SPHttpClient.configurations.v1, {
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
    private mapKBArticle(item: any): IKBArticle {
        let tags: string[] = [];
        if (item.Tags) {
            try {
                tags = JSON.parse(item.Tags);
            }
            catch {
                tags = [];
            }
        }
        let relatedArticleIds: string[] = [];
        if (item.RelatedArticleIds) {
            try {
                relatedArticleIds = JSON.parse(item.RelatedArticleIds);
            }
            catch {
                relatedArticleIds = [];
            }
        }
        return {
            id: String(item.Id),
            articleNumber: item.ArticleNumber || `KB${item.Id}`,
            title: item.Title || "",
            summary: item.Summary || "",
            content: item.Content || "",
            category: item.Category || "General",
            categoryId: item.CategoryId,
            tags,
            status: item.Status || KBArticleStatus.Draft,
            publishedOn: item.PublishedOn,
            author: item.Author
                ? {
                    id: String(item.Author.Id),
                    displayName: item.Author.Title,
                    email: item.Author.EMail || "",
                }
                : { id: "", displayName: "Unknown", email: "" },
            viewCount: item.ViewCount || 0,
            helpfulCount: item.HelpfulCount || 0,
            notHelpfulCount: item.NotHelpfulCount || 0,
            linkedTicketIds: item.LinkedTicketIds ? item.LinkedTicketIds.split(",") : undefined,
            relatedArticleIds,
            createdOn: item.Created,
            modifiedOn: item.Modified,
        };
    }
}
