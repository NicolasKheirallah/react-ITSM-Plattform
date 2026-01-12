import * as React from "react";
import * as ReactDom from "react-dom";
import { Version } from "@microsoft/sp-core-library";
import { IPropertyPaneConfiguration, PropertyPaneTextField, PropertyPaneToggle, PropertyPaneLabel, } from "@microsoft/sp-property-pane";
import { BaseClientSideWebPart } from "@microsoft/sp-webpart-base";
import { ThemeProvider, ThemeChangedEventArgs, IReadonlyTheme, } from "@microsoft/sp-component-base";
import { initializeIcons } from "@fluentui/font-icons-mdl2";
import SupportHub from "./components/SupportHub";
import { AppProvider } from "./state/AppContext";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { ISupportHubConfig } from "./data/models";
import { NotificationService } from "./services/NotificationService";
export interface ISupportHubWebPartProps {
    siteUrl?: string;
    defaultAssignmentGroup: string;
    businessHoursStart: string;
    businessHoursEnd: string;
    businessDays: string;
    enableChangeModule: boolean;
    enableCmdbModule: boolean;
    enableSlaBadges: boolean;
}
export default class SupportHubWebPart extends BaseClientSideWebPart<ISupportHubWebPartProps> {
    private _themeProvider: ThemeProvider | undefined;
    private _themeVariant: IReadonlyTheme | undefined;
    protected async onInit(): Promise<void> {
        await super.onInit();
        initializeIcons();
        this._themeProvider = this.context.serviceScope.consume(ThemeProvider.serviceKey);
        this._themeVariant = this._themeProvider?.tryGetTheme();
        this._themeProvider?.themeChangedEvent.add(this, this._handleThemeChangedEvent);
        return Promise.resolve();
    }
    private _handleThemeChangedEvent(args: ThemeChangedEventArgs): void {
        this._themeVariant = args.theme;
        this.render();
    }
    public render(): void {
        const config = this._buildConfig();
        const appContent = React.createElement(AppProvider, {
            webPartContext: this.context,
            config: config,
            children: React.createElement(SupportHub, {}),
        });
        const element: React.ReactElement = React.createElement(ErrorBoundary, {
            children: appContent,
            onError: (error: Error) => {
                console.error("[M365 Support Hub] Critical error:", error);
            },
        });
        ReactDom.render(element, this.domElement);
    }
    private _buildConfig(): ISupportHubConfig {
        const businessDays = this.properties.businessDays
            ? this.properties.businessDays
                .split(",")
                .map((d) => parseInt(d.trim(), 10))
                .filter((d) => !isNaN(d))
            : [1, 2, 3, 4, 5];
        return {
            siteUrl: this.properties.siteUrl || this.context.pageContext.web.absoluteUrl,
            defaultAssignmentGroup: this.properties.defaultAssignmentGroup || "",
            businessHours: {
                startTime: this.properties.businessHoursStart || "09:00",
                endTime: this.properties.businessHoursEnd || "17:00",
                businessDays: businessDays,
            },
            enableChangeModule: this.properties.enableChangeModule !== false,
            enableCmdbModule: this.properties.enableCmdbModule !== false,
            enableSlaBadges: this.properties.enableSlaBadges !== false,
        };
    }
    protected onDispose(): void {
        this._themeProvider?.themeChangedEvent.remove(this, this._handleThemeChangedEvent);
        NotificationService.getInstance().dispose();
        ReactDom.unmountComponentAtNode(this.domElement);
    }
    protected get dataVersion(): Version {
        return Version.parse("1.0");
    }
    protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
        return {
            pages: [
                {
                    header: {
                        description: "Configure the M365 Support Hub web part settings.",
                    },
                    displayGroupsAsAccordion: true,
                    groups: [
                        {
                            groupName: "Data Source",
                            groupFields: [
                                PropertyPaneTextField("defaultAssignmentGroup", {
                                    label: "Default Assignment Group",
                                    description: "ID of the default group for new tickets",
                                    placeholder: "Enter group ID",
                                }),
                            ],
                        },
                        {
                            groupName: "Business Hours (SLA Calculation)",
                            isCollapsed: true,
                            groupFields: [
                                PropertyPaneLabel("businessHoursLabel", {
                                    text: "Configure business hours for SLA calculations.",
                                }),
                                PropertyPaneTextField("businessHoursStart", {
                                    label: "Start Time",
                                    description: "Format: HH:mm (24-hour)",
                                    placeholder: "09:00",
                                }),
                                PropertyPaneTextField("businessHoursEnd", {
                                    label: "End Time",
                                    description: "Format: HH:mm (24-hour)",
                                    placeholder: "17:00",
                                }),
                                PropertyPaneTextField("businessDays", {
                                    label: "Business Days",
                                    description: "Comma-separated: 1=Mon, 2=Tue, ..., 7=Sun",
                                    placeholder: "1,2,3,4,5",
                                }),
                            ],
                        },
                        {
                            groupName: "Feature Flags",
                            isCollapsed: true,
                            groupFields: [
                                PropertyPaneToggle("enableChangeModule", {
                                    label: "Enable Change Management",
                                    checked: this.properties.enableChangeModule !== false,
                                    onText: "Enabled",
                                    offText: "Disabled",
                                }),
                                PropertyPaneToggle("enableCmdbModule", {
                                    label: "Enable CMDB",
                                    checked: this.properties.enableCmdbModule !== false,
                                    onText: "Enabled",
                                    offText: "Disabled",
                                }),
                                PropertyPaneToggle("enableSlaBadges", {
                                    label: "Show SLA Badges",
                                    checked: this.properties.enableSlaBadges !== false,
                                    onText: "Enabled",
                                    offText: "Disabled",
                                }),
                            ],
                        },
                    ],
                },
            ],
        };
    }
}
