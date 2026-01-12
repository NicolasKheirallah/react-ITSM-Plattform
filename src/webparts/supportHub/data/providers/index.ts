export { IDataProvider, IDataProviderConfig, IDataProviderFactory, } from "./IDataProvider";
export { BaseDataProvider } from "./BaseDataProvider";
export { SharePointDataProvider } from "./SharePointDataProvider";
import { IDataProvider, IDataProviderConfig } from "./IDataProvider";
import { SharePointDataProvider } from "./SharePointDataProvider";
export class DataProviderFactory {
    public static createProvider(config: IDataProviderConfig): IDataProvider {
        return new SharePointDataProvider(config);
    }
}
