import * as React from "react";
import { IDataProvider } from "../../data/providers/IDataProvider";
import { IStandardChangeTemplate, ChangeType } from "../../data/models";
import { Stack, Text, IStackTokens, SearchBox, Spinner, SpinnerSize, DocumentCard, DocumentCardTitle, DocumentCardActivity, DocumentCardDetails, IDocumentCardStyles, PrimaryButton, MessageBar, MessageBarType, Pivot, PivotItem, } from "@fluentui/react";
const gapStackTokens: IStackTokens = { childrenGap: 20 };
const cardStyles: IDocumentCardStyles = {
    root: {
        display: "inline-block",
        marginRight: 20,
        marginBottom: 20,
        width: 320,
        minWidth: 320,
    },
};
interface IStandardChangeCatalogProps {
    dataProvider: IDataProvider;
    currentUser: {
        id: string;
        displayName: string;
    };
    onTemplateSelected: (changeId: string) => void;
    onCancel: () => void;
}
export const StandardChangeCatalog: React.FC<IStandardChangeCatalogProps> = ({ dataProvider, currentUser, onTemplateSelected, onCancel, }) => {
    const [templates, setTemplates] = React.useState<IStandardChangeTemplate[]>([]);
    const [isLoading, setIsLoading] = React.useState<boolean>(true);
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [filterText, setFilterText] = React.useState<string>("");
    const [selectedCategory, setSelectedCategory] = React.useState<string>("All");
    const [creationStatus, setCreationStatus] = React.useState<string | undefined>(undefined);
    React.useEffect(() => {
        loadTemplates();
    }, []);
    const loadTemplates = async () => {
        setIsLoading(true);
        const result = await dataProvider.getStandardChangeTemplates();
        if (result.success && result.data) {
            setTemplates(result.data);
        }
        else {
            setError(result.error?.message || "Failed to load templates");
        }
        setIsLoading(false);
    };
    const handleCreateChange = async (template: IStandardChangeTemplate) => {
        setCreationStatus(`Creating change from template "${template.name}"...`);
        try {
            const result = await dataProvider.createChangeFromTemplate(template.id);
            if (result.success && result.data) {
                onTemplateSelected(result.data.id);
            }
            else {
                setError(result.error?.message || "Failed to create change");
                setCreationStatus(undefined);
            }
        }
        catch (e: any) {
            setError(e.message);
            setCreationStatus(undefined);
        }
    };
    const categories = [
        "All",
        ...Array.from(new Set(templates.map((t) => t.category || "General"))),
    ];
    const filteredTemplates = templates.filter((t) => {
        const matchesSearch = t.name.toLowerCase().includes(filterText.toLowerCase()) ||
            (t.description || "").toLowerCase().includes(filterText.toLowerCase());
        const matchesCategory = selectedCategory === "All" ||
            (t.category || "General") === selectedCategory;
        return matchesSearch && matchesCategory;
    });
    if (isLoading && !templates.length) {
        return (<Spinner size={SpinnerSize.large} label="Loading standard change templates..."/>);
    }
    return (<Stack tokens={gapStackTokens} styles={{ root: { padding: 20 } }}>
      <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
        <Text variant="xLarge">Standard Change Catalog</Text>
        <PrimaryButton text="Cancel" onClick={onCancel}/>
      </Stack>

      <Text variant="medium">
        Select a template to create a pre-approved standard change request.
      </Text>

      {error && (<MessageBar messageBarType={MessageBarType.error} onDismiss={() => setError(undefined)}>
          {error}
        </MessageBar>)}

      {creationStatus && (<Spinner label={creationStatus} size={SpinnerSize.large}/>)}

      {!creationStatus && (<>
          <Stack horizontal tokens={gapStackTokens} verticalAlign="end">
            <SearchBox placeholder="Search templates..." onChange={(_, val) => setFilterText(val || "")} styles={{ root: { width: 300 } }}/>
          </Stack>

          <Pivot onLinkClick={(item) => setSelectedCategory(item?.props.headerText || "All")}>
            {categories.map((cat) => (<PivotItem headerText={cat} key={cat}>
                <Stack horizontal wrap tokens={{ childrenGap: 20 }} styles={{ root: { marginTop: 20 } }}>
                  {filteredTemplates.length === 0 && (<Text>No templates found.</Text>)}
                  {filteredTemplates.map((template) => (<DocumentCard key={template.id} styles={cardStyles} onClick={() => handleCreateChange(template)}>
                      <DocumentCardTitle title={template.name} shouldTruncate/>
                      <DocumentCardDetails>
                        <Stack styles={{ root: { padding: "0 16px 16px 16px" } }} tokens={{ childrenGap: 8 }}>
                          <Text variant="small">
                            {template.description || "No description"}
                          </Text>
                          <Text variant="smallPlus" style={{ fontWeight: 600, color: "#0078d4" }}>
                            Risk: {template.riskLevel || "Low"}
                          </Text>
                        </Stack>
                      </DocumentCardDetails>
                      <DocumentCardActivity activity={`Category: ${template.category || "General"}`} people={[{ name: "System", profileImageSrc: "" }]}/>
                    </DocumentCard>))}
                </Stack>
              </PivotItem>))}
          </Pivot>
        </>)}
    </Stack>);
};
