import axios from "axios";
import { GetEntityByDomainRes } from "./type";
import { api } from "../../../shared/services/api/client";
export async function getEntityByDomain(domain: string) {

    const res = await api.get<GetEntityByDomainRes>("/authen/account/get-entity-by-domain", {
        params: { domain },
        timeout: 1000,
    });
    return res.data;
}