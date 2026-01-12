import { ICategoryRoutingRule } from "../data/models";
import { IDataProvider } from "../data/providers";
import { Logger } from "../utils/Logger";
export class RoutingService {
    private static instance: RoutingService;
    private rules: ICategoryRoutingRule[] = [];
    private dataProvider: IDataProvider | undefined;
    private constructor() { }
    public static getInstance(): RoutingService {
        if (!RoutingService.instance) {
            RoutingService.instance = new RoutingService();
        }
        return RoutingService.instance;
    }
    public initialize(dataProvider: IDataProvider) {
        this.dataProvider = dataProvider;
        this.loadRules();
    }
    public async loadRules() {
        if (!this.dataProvider)
            return;
        try {
            const result = await this.dataProvider.getRoutingRules();
            if (result.success && result.data) {
                this.rules = result.data;
            }
        }
        catch (error) {
            Logger.error("Failed to load routing rules", error);
        }
    }
    public getAssignmentGroup(category: string, subcategory?: string): string | null {
        const matches = this.rules.filter((r) => r.isActive &&
            r.category === category &&
            (!r.subcategory || r.subcategory === subcategory));
        matches.sort((a, b) => {
            if (a.subcategory && !b.subcategory)
                return -1;
            if (!a.subcategory && b.subcategory)
                return 1;
            return (a.sortOrder || 0) - (b.sortOrder || 0);
        });
        if (matches.length > 0) {
            return matches[0].assignmentGroupId;
        }
        return null;
    }
    public addRule(rule: ICategoryRoutingRule): void {
        this.rules.push(rule);
    }
}
