export class SharePointQueryBuilder {
    private _select: string[] = [];
    private _expand: string[] = [];
    private _filter: string[] = [];
    private _orderBy: string[] = [];
    private _top: number = 0;
    private _skip: number = 0;
    public select(...fields: string[]): SharePointQueryBuilder {
        this._select.push(...fields);
        return this;
    }
    public expand(...fields: string[]): SharePointQueryBuilder {
        this._expand.push(...fields);
        return this;
    }
    public filter(condition: string): SharePointQueryBuilder {
        if (condition) {
            this._filter.push(condition);
        }
        return this;
    }
    public orderBy(field: string, direction: "asc" | "desc" = "asc"): SharePointQueryBuilder {
        this._orderBy.push(`${field} ${direction}`);
        return this;
    }
    public top(count: number): SharePointQueryBuilder {
        this._top = count;
        return this;
    }
    public skip(count: number): SharePointQueryBuilder {
        this._skip = count;
        return this;
    }
    public build(): string {
        const parts: string[] = [];
        if (this._select.length > 0) {
            parts.push(`$select=${this._select.join(",")}`);
        }
        if (this._expand.length > 0) {
            parts.push(`$expand=${this._expand.join(",")}`);
        }
        if (this._filter.length > 0) {
            parts.push(`$filter=${this._filter.join(" and ")}`);
        }
        if (this._orderBy.length > 0) {
            parts.push(`$orderby=${this._orderBy.join(",")}`);
        }
        if (this._top > 0) {
            parts.push(`$top=${this._top}`);
        }
        if (this._skip > 0) {
            parts.push(`$skip=${this._skip}`);
        }
        return parts.join("&");
    }
}
