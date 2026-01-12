import { WebPartContext } from "@microsoft/sp-webpart-base";
import { SPHttpClient, SPHttpClientResponse } from "@microsoft/sp-http";
import { Logger } from "../utils/Logger";
import { IKBAutoSource, IGroupReference } from "../data/models/ISettings";
import * as strings from "SupportHubWebPartStrings";
export interface IKBSearchResult {
    id: string;
    title: string;
    summary: string;
    url: string;
    category?: string;
    author: string;
    modifiedDate: Date;
    viewsRecent?: number;
    sourceType: "auto";
    sourceId: string;
    accessGroups?: IGroupReference[];
}
export interface IKBSearchOptions {
    rowLimit?: number;
    startRow?: number;
    category?: string;
    sortBy?: "relevance" | "date" | "views";
    sortDirection?: "asc" | "desc";
}
export interface IKBSearchResults {
    results: IKBSearchResult[];
    totalRows: number;
    categoryRefiners?: Array<{
        value: string;
        count: number;
    }>;
}
export class KBSearchService {
    private context: WebPartContext | null = null;
    public initialize(context: WebPartContext): void {
        this.context = context;
    }
    public async searchAutoSources(sources: IKBAutoSource[], query: string, options: IKBSearchOptions = {}): Promise<IKBSearchResults> {
        if (!this.context) {
            throw new Error(strings.KBSearchInitError);
        }
        const enabledSources = sources.filter((s) => s.enabled !== false);
        if (enabledSources.length === 0) {
            return { results: [], totalRows: 0, categoryRefiners: [] };
        }
        const allResults: IKBSearchResult[] = [];
        const categoryMap = new Map<string, number>();
        let totalRows = 0;
        for (const source of enabledSources) {
            try {
                const sourceResults = await this.searchSource(source, query, options);
                allResults.push(...sourceResults.results);
                totalRows += sourceResults.totalRows;
                sourceResults.categoryRefiners?.forEach((r) => {
                    const existing = categoryMap.get(r.value) || 0;
                    categoryMap.set(r.value, existing + r.count);
                });
            }
            catch (error) {
                Logger.error(`Failed to search source ${source.name}`, error);
            }
        }
        const sortedResults = this.sortResults(allResults, options);
        const { rowLimit = 50, startRow = 0 } = options;
        const paginatedResults = sortedResults.slice(startRow, startRow + rowLimit);
        const categoryRefiners = Array.from(categoryMap.entries()).map(([value, count]) => ({ value, count }));
        return {
            results: paginatedResults,
            totalRows,
            categoryRefiners,
        };
    }
    private async searchSource(source: IKBAutoSource, query: string, options: IKBSearchOptions): Promise<IKBSearchResults> {
        const categoryProperty = source.categoryManagedProperty || "RefinableString00";
        let queryText = `contenttype:SitePage Path:"${source.siteUrl}/SitePages"`;
        if (query && query.trim()) {
            queryText += ` ${query.trim()}`;
        }
        if (options.category) {
            queryText += ` ${categoryProperty}:"${options.category}"`;
        }
        if (source.additionalFilter) {
            queryText += ` ${source.additionalFilter}`;
        }
        const sortList = this.buildSortList(options.sortBy || "relevance", options.sortDirection || "desc");
        const searchUrl = `${this.context!.pageContext.web.absoluteUrl}/_api/search/query`;
        const searchPayload = {
            request: {
                Querytext: queryText,
                SelectProperties: {
                    results: [
                        "Title",
                        "Path",
                        "Description",
                        "Author",
                        "LastModifiedTime",
                        "ViewsRecent",
                        categoryProperty,
                    ],
                },
                RowLimit: options.rowLimit || 50,
                StartRow: options.startRow || 0,
                TrimDuplicates: true,
                EnableSorting: true,
                SortList: { results: sortList },
                Refiners: categoryProperty,
            },
        };
        const response: SPHttpClientResponse = await this.context!.spHttpClient.post(searchUrl, SPHttpClient.configurations.v1, {
            headers: {
                Accept: "application/json;odata=verbose",
                "Content-Type": "application/json;odata=verbose",
                "odata-version": "",
            },
            body: JSON.stringify(searchPayload),
        });
        if (!response.ok) {
            throw new Error(strings.KBSearchFailed.replace("{0}", response.statusText));
        }
        const data = await response.json();
        return this.parseSearchResults(data, source, categoryProperty);
    }
    public getCreateArticleUrl(source: IKBAutoSource): string {
        return `${source.siteUrl}/_layouts/15/CreatePage.aspx`;
    }
    public getManageArticlesUrl(source: IKBAutoSource): string {
        return `${source.siteUrl}/SitePages/Forms/AllPages.aspx`;
    }
    private sortResults(results: IKBSearchResult[], options: IKBSearchOptions): IKBSearchResult[] {
        const { sortBy = "relevance", sortDirection = "desc" } = options;
        const modifier = sortDirection === "asc" ? 1 : -1;
        return results.sort((a, b) => {
            switch (sortBy) {
                case "date":
                    return (modifier * (b.modifiedDate.getTime() - a.modifiedDate.getTime()));
                case "views":
                    return modifier * ((b.viewsRecent || 0) - (a.viewsRecent || 0));
                default:
                    return 0;
            }
        });
    }
    private buildSortList(sortBy: string, sortDirection: string): Array<{
        Property: string;
        Direction: number;
    }> {
        const direction = sortDirection === "asc" ? 0 : 1;
        switch (sortBy) {
            case "date":
                return [{ Property: "LastModifiedTime", Direction: direction }];
            case "views":
                return [{ Property: "ViewsRecent", Direction: direction }];
            default:
                return [{ Property: "Rank", Direction: 1 }];
        }
    }
    private parseSearchResults(data: unknown, source: IKBAutoSource, categoryProperty: string): IKBSearchResults {
        const results: IKBSearchResult[] = [];
        let totalRows = 0;
        const categoryRefiners: Array<{
            value: string;
            count: number;
        }> = [];
        try {
            const searchData = data as any;
            const primaryResults = searchData?.d?.query?.PrimaryQueryResult;
            if (primaryResults) {
                totalRows = primaryResults.RelevantResults?.TotalRows || 0;
                const rows = primaryResults.RelevantResults?.Table?.Rows?.results || [];
                for (const row of rows) {
                    const cells = row.Cells?.results || [];
                    const result = this.parseSearchRow(cells, source, categoryProperty);
                    if (result) {
                        results.push(result);
                    }
                }
                const refiners = primaryResults.RefinementResults?.Refiners?.results || [];
                for (const refiner of refiners) {
                    if (refiner.Name === categoryProperty) {
                        const entries = refiner.Entries?.results || [];
                        for (const entry of entries) {
                            categoryRefiners.push({
                                value: entry.RefinementValue || "",
                                count: entry.RefinementCount || 0,
                            });
                        }
                    }
                }
            }
        }
        catch (error) {
            Logger.error(strings.KBSearchParseError, error);
        }
        return { results, totalRows, categoryRefiners };
    }
    private parseSearchRow(cells: any[], source: IKBAutoSource, categoryProperty: string): IKBSearchResult | null {
        try {
            const getValue = (key: string): string => {
                const cell = cells.find((c) => c.Key === key);
                return cell?.Value || "";
            };
            const path = getValue("Path");
            if (!path)
                return null;
            return {
                id: path,
                title: getValue("Title") || strings.KBSearchDefaultTitle,
                summary: getValue("Description") || "",
                url: path,
                category: getValue(categoryProperty) || undefined,
                author: getValue("Author") || strings.KBSearchUnknownAuthor,
                modifiedDate: new Date(getValue("LastModifiedTime") || Date.now()),
                viewsRecent: parseInt(getValue("ViewsRecent") || "0", 10),
                sourceType: "auto",
                sourceId: source.id,
                accessGroups: source.accessGroups,
            };
        }
        catch (error) {
            Logger.error("Failed to parse search row", error);
            return null;
        }
    }
}
